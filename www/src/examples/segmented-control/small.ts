import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { SegmentedControl } from "../../../../src/SegmentedControl.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.lg },
	caption: { margin: 0, fontSize: font.sm, color: color.muted },
})

const ranges = [
	{ value: "day", label: "Day" },
	{ value: "week", label: "Week" },
	{ value: "month", label: "Month" },
	// the plan covers a month of history
	{ value: "year", label: "Year", disabled: true },
]

const Message = UiSchema.TaggedEnum({ PickedRange: { value: Schema.String } })

export const UsageRange = Html.component({
	name: "UsageRange",
	model: Schema.Struct({ range: Schema.String }),
	message: Message,
}).make({
	init: () => ({ range: "week" }),
	update: { PickedRange: ($, { value }) => $.evolve({ range: value }) },
	view: (h, { range }) =>
		h.div.attrs(sx(styles.row)).children(
			SegmentedControl(h, { label: "Range", size: "sm", value: range, options: ranges, onChange: (value) => Message.PickedRange({ value }) }),
			h.p.attrs(sx(styles.caption)).children(`Runs this ${range}: 1,284`),
		),
})

export const example = {
	title: "Small, with a disabled segment",
	description: "The arrow keys skip a disabled segment.",
	order: 2,
}
