import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { buttonStyle } from "../../../../src/Button.ts"
import { sx } from "../../../../src/Sx.ts"
import { Tip, TipGroup } from "../../../../src/Tip.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	toolbar: {
		display: "inline-flex",
		gap: space.xxs,
		padding: space.xs,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
	},
	divider: { inlineSize: 1, marginInline: space.xs, backgroundColor: color.line },
})

const tools = [
	{ id: "bold", label: "Bold", tip: "Bold  ⌘B", d: "M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z" },
	{ id: "italic", label: "Italic", tip: "Italic  ⌘I", d: "M14 5h-4M14 19h-4M13 5l-2 14" },
	{ id: "strike", label: "Strikethrough", tip: "Strikethrough  ⌘⇧X", d: "M5 12h14M16 7c-.8-1.3-2.3-2-4-2-2.2 0-4 1.2-4 3 0 1.4 1 2.3 3 3M8 17c.8 1.3 2.3 2 4 2 2.2 0 4-1.2 4-3" },
	{ id: "code", label: "Inline code", tip: "Inline code  ⌘E", d: "M9 8l-4 4 4 4M15 8l4 4-4 4" },
	{ id: "link", label: "Link", tip: "Link  ⌘K", d: "M10 14a4 4 0 0 0 5.7 0l2.8-2.8a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-2.8 2.8a4 4 0 0 0 5.7 5.7l1-1" },
] as const

const Message = UiSchema.TaggedEnum({ RequestedOpenTip: { id: Schema.String }, RequestedCloseTip: { id: Schema.String } })

export const FormattingToolbar = Html.component({
	name: "FormattingToolbar",
	model: Schema.Struct({ tip: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ tip: null }),
	update: {
		RequestedOpenTip: ($, { id }) => $.evolve({ tip: id }),
		// a late close from the tip just left mustn't close the one just opened
		RequestedCloseTip: ($, { id }) => ($.model.tip === id ? $.evolve({ tip: null }) : $.model),
	},
	view: (h, { tip }) =>
		// in a group the first tip waits for the hover delay; the next one shows at once
		TipGroup(h, () =>
			h.div.attrs({ role: "group", "aria-label": "Formatting", ...sx(styles.toolbar) }).children(
				tools.flatMap((tool, i) => [
					...(i === 3 ? [h.span.key("divider").attrs({ "aria-hidden": "true", ...sx(styles.divider) })] : []),
					Tip(h, {
						key: tool.id,
						open: tip === tool.id,
						text: tool.tip,
						onRequestedOpen: Message.RequestedOpenTip({ id: tool.id }),
						onRequestedClose: Message.RequestedCloseTip({ id: tool.id }),
						trigger: (tooltip) =>
							tooltip.trigger(h.button).attrs({ type: "button", "aria-label": tool.label, ...sx(...buttonStyle({ emphasis: "ghost", iconOnly: true, size: "sm" })) }).children(
								h.svg.attrs({ width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" })
									.children(h.path.attrs({ d: tool.d })),
							),
					}),
				]),
			),
		),
})

export const example = {
	title: "Toolbar",
	description: "Hover one button and wait: its tip shows. Move along the row and the next tips show at once, without the delay or the fade.",
	uses: "button-family",
}
