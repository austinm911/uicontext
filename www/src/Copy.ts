import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Schema } from "effect"
import { Icon } from "./icons.ts"

// The docs' copy button: an icon that turns into a check once the text is on the clipboard. With
// `page`, it copies the page it's on as Markdown instead of a fixed value.

const Message = UiSchema.TaggedEnum({
	ClickedCopy: {},
	CompletedCopy: { attempt: Schema.Number, copied: Schema.Boolean },
	CompletedFeedbackDelay: { attempt: Schema.Number },
})

const WriteClipboard = Command.make(
	"Site.WriteClipboard",
	{ args: { value: Schema.String, page: Schema.Boolean, attempt: Schema.Number }, mode: "switch" },
	({ value, page, attempt }) =>
		Effect.tryPromise({
			try: () => navigator.clipboard.writeText(page ? pageMarkdown() : value),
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
		/** copy the page as Markdown instead of `value` */
		page: Schema.optional(Schema.Boolean),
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
				.run(WriteClipboard.make({ value: $.props.value, page: $.props.page === true, attempt }))
		},
		CompletedCopy: ($, { attempt, copied }) =>
			attempt !== $.model.attempt ? $.model
				: $.evolve({ feedback: copied ? "copied" : "failed" }).run(WaitForFeedback.make({ attempt })),
		CompletedFeedbackDelay: ($, { attempt }) => (attempt === $.model.attempt ? $.evolve({ feedback: "idle" }) : $.model),
	},
	view: (h, { feedback }) => {
		const { label, text } = h.props
		return h.button
			.attrs({
				type: "button",
				class: text === undefined ? "copy-icon" : "copy-icon copy-icon--text",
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

/** The page's article as Markdown: headings, paragraphs, lists, tables and code, without controls. */
export const pageMarkdown = (): string => {
	const root = document.querySelector("[data-copy-page]")
	if (root === null) return document.title
	const blocks: Array<string> = []
	const text = (node: Node): string => {
		if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? ""
		if (!(node instanceof HTMLElement) || node.hasAttribute("data-copy-skip")) return ""
		const inner = [...node.childNodes].map(text).join("")
		if (node.tagName === "CODE") return `\`${inner}\``
		if (node.tagName === "A" && node.getAttribute("href")?.startsWith("http")) return `[${inner}](${node.getAttribute("href")})`
		return inner
	}
	const walk = (node: Element) => {
		if (!(node instanceof HTMLElement) || node.hasAttribute("data-copy-skip")) return
		const tag = node.tagName
		if (/^H[1-4]$/u.test(tag)) {
			blocks.push(`${"#".repeat(Number(tag[1]))} ${node.textContent?.trim() ?? ""}`)
		} else if (tag === "P") {
			const line = text(node).trim()
			if (line !== "") blocks.push(line)
		} else if (tag === "PRE") {
			const code = [...node.querySelectorAll(".line")].map((line) => line.textContent ?? "").join("\n") || (node.textContent ?? "")
			blocks.push(`\`\`\`${node.dataset["lang"] ?? ""}\n${code.replace(/\n$/u, "")}\n\`\`\``)
		} else if (tag === "UL" || tag === "OL") {
			blocks.push([...node.children].map((li, i) => `${tag === "OL" ? `${i + 1}.` : "-"} ${text(li).trim()}`).join("\n"))
		} else if (tag === "TABLE") {
			const rows = [...node.querySelectorAll("tr")].map((tr) => [...tr.children].map((cell) => text(cell).trim().replaceAll("|", "\\|")))
			const [head, ...body] = rows
			if (head !== undefined) {
				blocks.push([`| ${head.join(" | ")} |`, `| ${head.map(() => "---").join(" | ")} |`, ...body.map((r) => `| ${r.join(" | ")} |`)].join("\n"))
			}
		} else {
			for (const child of node.children) walk(child)
		}
	}
	walk(root)
	return `${blocks.join("\n\n")}\n\nSource: ${location.href}\n`
}
