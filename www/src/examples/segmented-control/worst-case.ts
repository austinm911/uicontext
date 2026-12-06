import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { SegmentedControl } from "../../../../src/SegmentedControl.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel } from "../_shared/worst-data.ts"

// a narrow column: long labels with huge counts, a German compound, and all eight segments it
// holds, with emoji, Chinese, Arabic, one letter and a disabled one
const styles = stylex.create({
	column: { display: "grid", gap: space.lg, inlineSize: "min(100%, 300px)" },
})

const states = [
	{ value: "waiting", label: "Waiting for customer reply", count: 10_000 },
	{ value: "german", label: germanLabel, count: 1_284 },
	{ value: "done", label: "Done", count: 0 },
]

const views = [
	{ value: "list", label: "List", icon: "☰" },
	{ value: "board", label: "Board" },
	{ value: "emoji", label: "🗓️" },
	{ value: "cjk", label: "时间线" },
	{ value: "rtl", label: "الجدول" },
	{ value: "x", label: "X" },
	{ value: "map", label: "Map", disabled: true },
	{ value: "gallery", label: "Gallery" },
]

const Message = UiSchema.TaggedEnum({ PickedState: { value: Schema.String }, PickedView: { value: Schema.String } })

export const SegmentedControlWorstCase = Html.component({
	name: "SegmentedControlWorstCase",
	model: Schema.Struct({ state: Schema.String, view: Schema.String }),
	message: Message,
}).make({
	init: () => ({ state: "german", view: "rtl" }),
	update: {
		PickedState: ($, { value }) => $.evolve({ state: value }),
		PickedView: ($, { value }) => $.evolve({ view: value }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.column)).children(
			SegmentedControl(h, { key: "state", label: "Show", fullWidth: true, value: model.state, options: states, onChange: (value) => Message.PickedState({ value }) }),
			SegmentedControl(h, { key: "view", label: "View", size: "sm", value: model.view, options: views, onChange: (value) => Message.PickedView({ value }) }),
		),
})

export const example = { title: "Worst case" }
