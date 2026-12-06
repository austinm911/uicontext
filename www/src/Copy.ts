import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Effect, Schema } from "effect"
import { Icon } from "./icons.ts"

// The docs' copy button: an icon that turns into a check once the text is on the clipboard. With
// `page`, it copies the page's Markdown twin (the head's `rel="alternate"` link) instead of a fixed
// value: as it is, or with a line asking an AI chat to use it.

const Page = Schema.Literals(["markdown", "chat"])

const Message = UiSchema.TaggedEnum({
	ClickedCopy: {},
	CompletedCopy: { attempt: Schema.Number, copied: Schema.Boolean },
	CompletedFeedbackDelay: { attempt: Schema.Number },
})

/** The address of the page's Markdown twin, from the head. */
export const twinHref = (): string | undefined =>
	document.querySelector<HTMLLinkElement>('link[rel="alternate"][type="text/markdown"]')?.href

/** The page's Markdown; for a chat, after a line that says what it is and where it came from. */
const pageText = async (page: typeof Page.Type): Promise<string> => {
	const href = twinHref()
	if (href === undefined) throw new Error("This page has no Markdown.")
	const response = await fetch(href)
	if (!response.ok) throw new Error(`${href} answered ${response.status}.`)
	const markdown = await response.text()
	return page === "markdown"
		? markdown
		: `Here is a page from the UiContext docs (${location.origin}${location.pathname}), components for Effect UI and StyleX. Use it to answer my questions.\n\n${markdown}`
}

/**
 * Writes text that is still loading. Safari allows the write only during the click, so it takes the
 * pending text as a ClipboardItem; a browser without one waits for the text, then writes it.
 */
const writeLater = (text: Promise<string>): Promise<void> =>
	typeof ClipboardItem === "function"
		? navigator.clipboard.write([new ClipboardItem({ "text/plain": text.then((value) => new Blob([value], { type: "text/plain" })) })])
		: text.then((value) => navigator.clipboard.writeText(value))

const WriteClipboard = Command.make(
	"Site.WriteClipboard",
	{ args: { value: Schema.String, page: Schema.optional(Page), attempt: Schema.Number }, mode: "switch" },
	({ value, page, attempt }) =>
		Effect.tryPromise({
			try: () => (page === undefined ? navigator.clipboard.writeText(value) : writeLater(pageText(page))),
			catch: () => "ClipboardUnavailable" as const,
		}).pipe(
			Effect.match({
				onSuccess: () => Message.CompletedCopy({ attempt, copied: true }),
				onFailure: () => Message.CompletedCopy({ attempt, copied: false }),
			}),
		),
)

const WaitForFeedback = Command.make(
	"Site.WaitForCopyFeedback",
	{ args: { attempt: Schema.Number }, mode: "switch" },
	({ attempt }) => Effect.sleep(1600).pipe(Effect.as(Message.CompletedFeedbackDelay({ attempt }))),
)

export const CopyIcon = Html.component({
	name: "CopyIcon",
	props: Schema.Struct({
		value: Schema.String,
		/** the button's accessible name: "Copy the install command" */
		label: Schema.String,
		/** a visible label beside the icon: "Copy page" */
		text: Schema.optional(Schema.String),
		/** copy the page's Markdown instead of `value`: as it is, or for an AI chat */
		page: Schema.optional(Page),
		/** `menu-item` draws it as an item of the page's menu */
		variant: Schema.optional(Schema.Literals(["menu-item"])),
	}),
	model: Schema.Struct({ attempt: Schema.Number, feedback: Schema.Literals(["idle", "copied", "failed"]) }),
	message: Message,
	restore: false,
}).make({
	init: () => ({ attempt: 0, feedback: "idle" }),
	update: {
		ClickedCopy: ($) => {
			const attempt = $.model.attempt + 1
			return $.evolve({ attempt, feedback: "idle" })
				.run(WriteClipboard.make({ value: $.props.value, page: $.props.page, attempt }))
		},
		CompletedCopy: ($, { attempt, copied }) =>
			attempt !== $.model.attempt ? $.model
				: $.evolve({ feedback: copied ? "copied" : "failed" }).run(WaitForFeedback.make({ attempt })),
		CompletedFeedbackDelay: ($, { attempt }) => (attempt === $.model.attempt ? $.evolve({ feedback: "idle" }) : $.model),
	},
	view: (h, { feedback }) => {
		const { label, text, variant } = h.props
		const base = text === undefined ? "copy-icon" : "copy-icon copy-icon--text"
		return h.button
			.attrs({
				type: "button",
				class: variant === "menu-item" ? `${base} page-open-item` : base,
				"aria-label": text === undefined ? label : undefined,
				title: text === undefined ? label : undefined,
				"data-state": feedback,
				"data-copy-skip": "",
			})
			.on("click", Message.ClickedCopy())
			.children(
				h.span.attrs({ class: "copy-icon-glyphs", "aria-hidden": "true" }).children(
					Icon(h, "copy", 15),
					Icon(h, "check", 15),
				),
				text === undefined ? null : h.span.children(text),
				h.span.attrs({ class: "visually-hidden", role: "status" }).children(
					feedback === "copied" ? "Copied" : feedback === "failed" ? "Couldn’t copy. Select the text instead." : "",
				),
			)
	},
})
