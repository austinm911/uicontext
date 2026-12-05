import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { NumberInput } from "../../../../src/NumberInput.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	grid: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: space.lg, inlineSize: "min(100%, 18rem)" },
	note: { gridColumnStart: "1", gridColumnEnd: "-1", margin: 0, fontSize: font.xs, color: color.muted, fontVariantNumeric: "tabular-nums" },
})

const Field = Schema.Literals(["x", "y", "width", "height"])

const Message = UiSchema.TaggedEnum({
	UpdatedFrame: { field: Field, value: Schema.NullOr(Schema.Number) },
	CommittedFrame: {},
})

// an inspector's frame: drag a label to scrub (Shift for ten, Alt for a tenth); one save per drag
export const FrameInspector = Html.component({
	name: "FrameInspector",
	model: Schema.Struct({ x: Schema.Number, y: Schema.Number, width: Schema.Number, height: Schema.Number, saves: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ x: 120, y: 48, width: 320, height: 180, saves: 0 }),
	update: {
		UpdatedFrame: ($, { field, value }) => (value === null ? $.model : { ...$.model, [field]: value }),
		CommittedFrame: ($) => $.evolve({ saves: (n) => n + 1 }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.grid)).children(
			Field.literals.map((field) =>
				NumberInput(h, {
					key: field,
					label: field === "x" ? "X" : field === "y" ? "Y" : field === "width" ? "W" : "H",
					value: model[field],
					min: field === "width" || field === "height" ? 1 : -10000,
					max: 10000,
					buttons: false,
					suffix: "px",
					onChange: (value) => Message.UpdatedFrame({ field, value }),
					onCommit: () => Message.CommittedFrame(),
				})),
			h.p.attrs({ role: "status", ...sx(styles.note) }).children(`Saved ${model.saves} ${model.saves === 1 ? "time" : "times"}`),
		),
})

export const example = {
	title: "Scrub",
	description: "Drag a label left or right to change its value, as in a design tool. The value follows the pointer; it saves once, on release.",
	order: 2,
}
