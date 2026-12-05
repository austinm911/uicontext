import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { sx } from "../../../../src/Sx.ts"
import { SwatchPicker } from "../../../../src/SwatchPicker.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	fill: (fill: string) => ({ backgroundColor: fill }),
	card: { display: "grid", gap: space.lg, inlineSize: "min(100%, 22rem)", padding: space.lg, borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel },
	preview: { display: "flex", alignItems: "center", gap: space.sm, fontSize: font.sm },
	label: { display: "inline-flex", alignItems: "center", gap: space.xs, paddingBlock: space.xxs, paddingInline: space.sm, borderRadius: corner.pill, borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, fontWeight: 500 },
	dot: { inlineSize: 8, blockSize: 8, borderRadius: corner.pill },
})

const colors = [
	{ value: "#6b7280", name: "Gray" },
	{ value: "#dc2626", name: "Red" },
	{ value: "#ea580c", name: "Orange" },
	{ value: "#ca8a04", name: "Yellow" },
	{ value: "#16a34a", name: "Green" },
	{ value: "#0891b2", name: "Teal" },
	{ value: "#2563eb", name: "Blue" },
	{ value: "#7c3aed", name: "Violet" },
	{ value: "#db2777", name: "Pink" },
]

const Message = UiSchema.TaggedEnum({ Picked: { color: Schema.String } })

// a label's color in an issue tracker; the arrow keys move between swatches and choose
export const LabelColor = Html.component({
	name: "LabelColor",
	model: Schema.Struct({ color: Schema.String }),
	message: Message,
}).make({
	init: () => ({ color: "#2563eb" }),
	update: { Picked: ($, { color }) => $.evolve({ color: () => color }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.card)).children(
			SwatchPicker(h, { name: "label-color", label: "Label color", swatches: colors, value: model.color, onChange: (c) => Message.Picked({ color: c ?? "" }) }),
			h.p.attrs(sx(styles.preview)).children(
				"Preview",
				h.span.attrs(sx(styles.label)).children(h.span.attrs({ "aria-hidden": "true", ...sx(styles.dot, styles.fill(model.color)) }), "customer-reported"),
			),
		),
})

export const example = { title: "A label's color" }
