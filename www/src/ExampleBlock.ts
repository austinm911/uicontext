import { UiSchema } from "@effect/ui"
import type { View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { sx } from "../../src/Sx.ts"
import { CodeLines } from "./Code.ts"
import { CopyIcon } from "./Copy.ts"
import { examplesOf, previews } from "./examples/index.ts"
import { displaySource, sources } from "./examples/sources.ts"
import { WithStill } from "./examples/stills.ts"
import { highlight } from "./Highlight.ts"
import { TrackIndicator } from "./Motion.ts"
import { PreviewTheme, previewThemes, themeLabels } from "./Themes.ts"

// A component page's example: Preview and Code tabs, the item's variants as a segmented control,
// the preview staged on a clean canvas in any of the registry's themes, and the example's source
// with its data files. The preview and the code come from the same file.

const Tab = Schema.Literals(["preview", "code"])
const Message = UiSchema.TaggedEnum({
	ClickedTab: { tab: Tab },
	ClickedVariant: { variant: Schema.String },
	ClickedFile: { file: Schema.String },
	ClickedTheme: { theme: PreviewTheme },
	ClickedExpand: {},
})

/** Lines shown before the code folds behind "View code". */
const peekLines = 18

export const ExampleBlock = Html.component({
	name: "ExampleBlock",
	props: Schema.Struct({ slug: Schema.String }),
	model: Schema.Struct({
		tab: Tab,
		variant: Schema.String,
		file: Schema.String,
		theme: PreviewTheme,
		expanded: Schema.Boolean,
	}),
	message: Message,
	restore: false,
}).make({
	init: ({ props }) => {
		const first = examplesOf(props.slug)?.[0]?.id ?? ""
		return { tab: "preview", variant: first, file: first, theme: "default", expanded: false }
	},
	update: {
		ClickedTab: ($, { tab }) => $.evolve({ tab }),
		// the stage crossfades to the new variant (base.css names the transition)
		ClickedVariant: ($, { variant }) =>
			variant === $.model.variant ? $.model : $.evolve({ variant, file: variant, expanded: false }).viewTransition(["variant"]),
		ClickedFile: ($, { file }) => $.evolve({ file, expanded: false }),
		ClickedTheme: ($, { theme }) => $.evolve({ theme }),
		ClickedExpand: ($) => $.evolve({ expanded: true }),
	},
	view: (h, { tab, variant, file, theme, expanded }): View.Content<typeof Message.Type> => {
		const variants = examplesOf(h.props.slug) ?? []
		const current = variants.find((v) => v.id === variant) ?? variants[0]
		if (current === undefined) return h.p.attr("class", "preview-wait").children("This item has no example yet.")
		const files = [current.id, ...(current.with ?? [])]
		const shownFile = files.includes(file) ? file : current.id
		const source = displaySource(sources[shownFile] ?? "")
		const lines = highlight(source)
		const folded = !expanded && lines.length > peekLines
		const tabId = (id: string) => h.id("tab", id)
		const panelId = (id: string) => h.id("panel", id)
		const fallback = (result: { readonly _tag: string }) => h.p.attrs({ role: "status", class: "preview-wait" }).children(
			result._tag === "Failure" ? "Couldn’t load this example. Reload to retry." : "Loading example…",
		)
		const themed = sx(...previewThemes[theme])
		return h.div.attr("class", "example").children(
			h.div.attr("class", "example-bar").children(
				h.div.attrs({ class: "line-tabs", role: "tablist", "aria-label": "Example" }).onMount(TrackIndicator({})).children(
					Tab.literals.map((option) =>
						h.button.key(option).attrs({
							type: "button",
							role: "tab",
							id: tabId(option),
							"aria-selected": String(option === tab),
							"aria-controls": panelId(option),
							tabindex: option === tab ? "0" : "-1",
						}).on("click", Message.ClickedTab({ tab: option })).children(option === "preview" ? "Preview" : "Code"),
					),
				),
				h.div.attr("class", "example-tools").children(
					variants.length > 1
						? h.div.attrs({ class: "seg-tabs", role: "group", "aria-label": "Variant" }).onMount(TrackIndicator({})).children(
							variants.map((v) =>
								h.button.key(v.id).attrs({ type: "button", "aria-pressed": String(v.id === current.id) })
									.on("click", Message.ClickedVariant({ variant: v.id })).children(v.label),
							),
						)
						: null,
					h.div.attrs({ class: "theme-dots", role: "group", "aria-label": "Preview theme", "data-copy-skip": "" }).children(
						PreviewTheme.literals.map((option) =>
							h.button.key(option).attrs({
								type: "button",
								class: `theme-dot theme-dot--${option}`,
								"aria-pressed": String(option === theme),
								"aria-label": themeLabels[option],
								title: themeLabels[option],
							}).on("click", Message.ClickedTheme({ theme: option })),
						),
					),
				),
			),
			h.div.attrs({ id: panelId("preview"), role: "tabpanel", "aria-labelledby": tabId("preview"), class: "example-panel", hidden: tab === "preview" ? undefined : "" }).children(
				h.div.attrs({ ...themed, class: `example-stage ${themed.class ?? ""}`, "data-copy-skip": "", "data-example": current.id }).children(
					h.div.attr("class", "example-stage-inner").children(
						WithStill(h, current.id, previews[current.id](h, { key: current.id, fallback })),
					),
				),
			),
			h.div.attrs({ id: panelId("code"), role: "tabpanel", "aria-labelledby": tabId("code"), class: "example-panel example-code", hidden: tab === "code" ? undefined : "" }).children(
				h.div.attr("class", "code-head").children(
					h.div.attrs({ class: "file-tabs", role: "group", "aria-label": "Files" }).children(
						files.map((name) =>
							h.button.key(name).attrs({ type: "button", "aria-pressed": String(name === shownFile), "data-copy-skip": "" })
								.on("click", Message.ClickedFile({ file: name })).children(`${name}.ts`),
						),
					),
					CopyIcon(h, { key: shownFile, props: { value: source, label: `Copy ${shownFile}.ts` } }),
				),
				h.div.attrs({ class: folded ? "code-body code-body--folded" : "code-body" }).children(
					CodeLines(h, { lines, lang: "ts", label: `${shownFile}.ts` }),
					folded
						? h.div.attrs({ class: "code-fold", "data-copy-skip": "" }).children(
							h.button.attrs({ type: "button", class: "pill-button" }).on("click", Message.ClickedExpand()).children("View code"),
						)
						: null,
				),
			),
		)
	},
})
