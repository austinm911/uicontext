import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { sx } from "../../../../src/Sx.ts"
import { SwatchPicker } from "../../../../src/SwatchPicker.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel } from "../_shared/worst-case.ts"

// a narrow column: 24 swatches that wrap, white and black, a pale theme color, a long and a German
// name, Chinese and Arabic names, a long label, and no color picked
const styles = stylex.create({
	column: { display: "grid", gap: space.lg, inlineSize: "min(100%, 240px)" },
})

const hues = [0, 15, 30, 45, 60, 90, 120, 150, 180, 200, 220, 240, 260, 280, 300, 320, 340]

const swatches = [
	{ value: "#ffffff", name: "White" },
	{ value: "#000000", name: "Black" },
	{ value: "oklch(96% 0.03 90)", name: "Cream, from the brand guide", ink: "dark" as const },
	{ value: "#fde68a", name: germanLabel },
	{ value: "#0891b2", name: "青绿色" },
	{ value: "#16a34a", name: "أخضر" },
	...hues.map((hue) => ({ value: `hsl(${hue} 70% 45%)`, name: `Hue ${hue}°`, ink: "light" as const })),
	{ value: "#e5e7eb", name: "Mist" },
]

const Message = UiSchema.TaggedEnum({ Picked: { color: Schema.NullOr(Schema.String) } })

export const SwatchPickerWorstCase = Html.component({
	name: "SwatchPickerWorstCase",
	model: Schema.Struct({ color: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ color: null }),
	update: { Picked: ($, { color }) => $.evolve({ color: () => color }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.column)).children(
			SwatchPicker(h, {
				name: "worst-color",
				label: "Color of the Northwind Industries Holdings customer-reported label",
				none: "No color",
				swatches,
				value: model.color,
				size: "sm",
				onChange: (color) => Message.Picked({ color }),
			}),
		),
})

export const example = { title: "Worst case" }
