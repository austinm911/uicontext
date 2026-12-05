import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { NumberScrubber } from "../../../../src/canvas/NumberScrubber.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ grid: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 120px))", gap: space.md } })

const Field = Schema.Literals(["w", "h", "rotation", "opacity"])
const Message = UiSchema.TaggedEnum({ RequestedValue: { field: Field, value: Schema.Number } })

// Drag a label sideways, use the arrow keys (Shift for 10), or type maths such as `+8` or `*2`.
export const SizeFields = Html.component({
	name: "SizeFields",
	model: Schema.Struct({ w: Schema.Number, h: Schema.Number, rotation: Schema.Number, opacity: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ w: 342, h: 88, rotation: 0, opacity: 100 }),
	update: { RequestedValue: ($, { field, value }) => $.set({ ...$.model, [field]: value }) },
	view: (h, m) =>
		h.div.attrs(sx(styles.grid)).children(
			NumberScrubber(h, { key: "w", props: { label: "W", name: "Width", value: m.w, min: 1 }, onEmit: { RequestedValue: ({ value }) => Message.RequestedValue({ field: "w", value }), RequestedShift: ({ by }) => Message.RequestedValue({ field: "w", value: m.w + by }) } }),
			NumberScrubber(h, { key: "h", props: { label: "H", name: "Height", value: m.h, min: 1 }, onEmit: { RequestedValue: ({ value }) => Message.RequestedValue({ field: "h", value }), RequestedShift: ({ by }) => Message.RequestedValue({ field: "h", value: m.h + by }) } }),
			NumberScrubber(h, { key: "rotation", props: { label: "°", name: "Rotation", value: m.rotation, unit: "°", precision: 1 }, onEmit: { RequestedValue: ({ value }) => Message.RequestedValue({ field: "rotation", value }), RequestedShift: ({ by }) => Message.RequestedValue({ field: "rotation", value: m.rotation + by }) } }),
			NumberScrubber(h, { key: "opacity", props: { label: "%", name: "Opacity", value: m.opacity, min: 0, max: 100, unit: "%", precision: 0 }, onEmit: { RequestedValue: ({ value }) => Message.RequestedValue({ field: "opacity", value }), RequestedShift: ({ by }) => Message.RequestedValue({ field: "opacity", value: m.opacity + by }) } }),
		),
})

export const example = { title: "Size and rotation", description: "Scrub, step or type maths; opacity stays between 0 and 100." }
