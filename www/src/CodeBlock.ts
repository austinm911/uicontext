import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { CodeLines } from "./Code.ts"
import { CopyIcon } from "./Copy.ts"
import { highlight, highlightShell } from "./Highlight.ts"

// A code block for the docs: highlighted, numbered when it's a whole file, a copy button in its
// corner, and folded behind "Expand" when it's long.

const Message = UiSchema.TaggedEnum({ ClickedExpand: {}, ClickedCollapse: {} })

export const CodeBlock = Html.component({
	name: "CodeBlock",
	props: Schema.Struct({
		source: Schema.String,
		/** what the block is, for its accessible name and copy button: "sizes.ts" */
		label: Schema.String,
		/** "ts" by default; "sh" for commands */
		lang: Schema.optional(Schema.String),
		/** line numbers, for whole files */
		numbered: Schema.optional(Schema.Boolean),
		/** lines shown before the rest folds behind "Expand": 20 by default, 0 never folds */
		fold: Schema.optional(Schema.Number),
	}),
	model: Schema.Struct({ expanded: Schema.Boolean }),
	message: Message,
	restore: false,
}).make({
	init: () => ({ expanded: false }),
	update: {
		ClickedExpand: ($) => $.evolve({ expanded: true }),
		ClickedCollapse: ($) => $.evolve({ expanded: false }),
	},
	view: (h, { expanded }) => {
		const { source, label, lang = "ts", numbered = false, fold = 20 } = h.props
		const lines = lang === "sh" ? highlightShell(source) : highlight(source)
		const long = fold > 0 && lines.length > fold + 4
		const folded = long && !expanded
		return h.div.attrs({ class: folded ? "code-block code-block--folded" : "code-block" }).children(
			h.div.attr("class", "code-block-copy").children(CopyIcon(h, { key: source, props: { value: source, label: `Copy ${label}` } })),
			CodeLines(h, { lines, lang, numbers: numbered, label }),
			folded
				? h.div.attrs({ class: "code-fold", "data-copy-skip": "" }).children(
					h.button.attrs({ type: "button", class: "pill-button", "aria-label": `Expand ${label}` }).on("click", Message.ClickedExpand()).children("Expand"),
				)
				: long
				? h.div.attrs({ class: "code-unfold", "data-copy-skip": "" }).children(
					h.button.attrs({ type: "button", class: "pill-button", "aria-label": `Collapse ${label}` }).on("click", Message.ClickedCollapse()).children("Collapse"),
				)
				: null,
		)
	},
})
