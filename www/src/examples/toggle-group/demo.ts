import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { mirrorInRtl } from "../../../../src/Direction.ts"
import { sx } from "../../../../src/Sx.ts"
import { ToggleGroup } from "../../../../src/ToggleGroup.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	bar: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.sm },
	icon: { inlineSize: 16, blockSize: 16 },
})

// alignment icons point along the line, so they flip in right-to-left text
const icon = <M>(h: Html.H<M>, d: string, mirror = false) =>
	h.svg.attrs({ viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "stroke-width": "1.6", "stroke-linecap": "round", "stroke-linejoin": "round", ...sx(styles.icon, mirror && mirrorInRtl) }).children(h.path.attr("d", d))

const marks = [
	{ value: "bold", label: "Bold", shortcut: "mod+b", d: "M4.5 3h4.25a2.5 2.5 0 0 1 0 5H4.5zM4.5 8h5a2.5 2.5 0 0 1 0 5h-5z" },
	{ value: "italic", label: "Italic", shortcut: "mod+i", d: "M10 3H6.5M9.5 13H6M8.75 3l-1.5 10" },
	{ value: "underline", label: "Underline", shortcut: "mod+u", d: "M4.5 3v4.5a3.5 3.5 0 0 0 7 0V3M3.5 13.5h9" },
	{ value: "strike", label: "Strikethrough", shortcut: "mod+shift+x", d: "M3 8h10M10.5 4.5C10 3.6 9.1 3 8 3 6.5 3 5.25 3.9 5.25 5.25 5.25 6.5 6.25 7.1 8 8c1.75.9 2.75 1.5 2.75 2.75C10.75 12.1 9.5 13 8 13c-1.25 0-2.25-.6-2.75-1.5" },
]

const alignments = [
	{ value: "start", label: "Align start", d: "M3 4h10M3 8h6M3 12h8" },
	{ value: "center", label: "Align center", d: "M3 4h10M5 8h6M4 12h8" },
	{ value: "end", label: "Align end", d: "M3 4h10M7 8h6M5 12h8" },
]

const Message = UiSchema.TaggedEnum({
	ChangedMarks: { marks: Schema.Array(Schema.String) },
	ChangedAlign: { align: Schema.Array(Schema.String) },
})

// a text toolbar: any marks at once, and one alignment at a time
export const TextToolbar = Html.component({
	name: "TextToolbar",
	model: Schema.Struct({ marks: Schema.Array(Schema.String), align: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ marks: ["bold"], align: ["start"] }),
	update: {
		ChangedMarks: ($, { marks }) => $.evolve({ marks }),
		// alignment always has one: pressing the current one again keeps it
		ChangedAlign: ($, { align }) => (align.length === 0 ? $.model : $.evolve({ align })),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.bar)).children(
			ToggleGroup(h, {
				key: "marks",
				label: "Text style",
				multiple: true,
				iconOnly: true,
				value: model.marks,
				items: marks.map((m) => ({ value: m.value, label: m.label, shortcut: m.shortcut, icon: icon(h, m.d) })),
				onChange: (next) => Message.ChangedMarks({ marks: next }),
			}),
			ToggleGroup(h, {
				key: "align",
				label: "Alignment",
				iconOnly: true,
				value: model.align,
				items: alignments.map((a) => ({ value: a.value, label: a.label, icon: icon(h, a.d, true) })),
				onChange: (next) => Message.ChangedAlign({ align: next }),
			}),
		),
})

export const example = { title: "Text toolbar" }
