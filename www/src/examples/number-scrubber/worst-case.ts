import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { NumberScrubber } from "../../../../src/canvas/NumberScrubber.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel } from "../_shared/worst-case.ts"

// Narrow fields: a position far off the page with decimals, a huge negative, a value set to its
// maximum, a mixed value, an Arabic label, a German name, and a disabled field.
const styles = stylex.create({ grid: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 96px))", gap: space.md } })

const Field = Schema.Literals(["x", "y", "letter", "width", "radius", "locked"])
type Field = typeof Field.Type
const Message = UiSchema.TaggedEnum({ UpdatedField: { field: Field, value: Schema.Number }, ShiftedField: { field: Field, by: Schema.Number } })

const fields: ReadonlyArray<{ readonly field: Field; readonly label: string; readonly name: string; readonly min?: number; readonly max?: number; readonly unit?: string; readonly precision?: number; readonly step?: number; readonly disabled?: boolean }> = [
	{ field: "x", label: "X", name: "X position", precision: 3 },
	{ field: "y", label: "Y", name: "Y position", precision: 3 },
	{ field: "letter", label: "ع", name: "تباعد الأحرف", unit: "%", step: 0.01, precision: 2 },
	{ field: "width", label: "W", name: "Width", min: 1 },
	{ field: "radius", label: "R", name: germanLabel, min: 0, max: 9999 },
	{ field: "locked", label: "°", name: "Rotation", unit: "°", disabled: true },
]

export const NumberScrubberWorstCase = Html.component({
	name: "NumberScrubberWorstCase",
	model: Schema.Struct({ x: Schema.Number, y: Schema.Number, letter: Schema.Number, widths: Schema.Array(Schema.Number), radius: Schema.Number, locked: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ x: 1_284_000.125, y: -98_765_432.5, letter: -0.03, widths: [1, 10_000, 342], radius: 9999, locked: 0 }),
	update: {
		UpdatedField: ($, { field, value }) => field === "width" ? $.evolve({ widths: (ws) => ws.map(() => value) }) : $.set({ ...$.model, [field]: value }),
		ShiftedField: ($, { field, by }) => field === "width" ? $.evolve({ widths: (ws) => ws.map((w) => Math.max(1, w + by)) }) : $.set({ ...$.model, [field]: $.model[field] + by }),
	},
	view: (h, m) => {
		const valueOf = (field: Field) => field === "width" ? (m.widths.every((w) => w === m.widths[0]) ? m.widths[0]! : null) : m[field]
		return h.div.attrs(sx(styles.grid)).children(
			fields.map(({ field, ...props }) => NumberScrubber(h, {
				key: field,
				props: { ...props, value: valueOf(field) },
				onEmit: {
					RequestedChange: ({ value }) => Message.UpdatedField({ field, value }),
					RequestedShift: ({ by }) => Message.ShiftedField({ field, by }),
				},
			})),
		)
	},
})

export const example = { title: "Worst case" }
