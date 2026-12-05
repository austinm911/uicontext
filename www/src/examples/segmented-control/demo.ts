import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { SegmentedControl } from "../../../../src/SegmentedControl.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	toolbar: {
		display: "flex",
		flexWrap: "wrap",
		alignItems: "center",
		justifyContent: "space-between",
		gap: space.lg,
		inlineSize: "min(100%, 34rem)",
	},
	heading: { margin: 0, fontSize: font.base, fontWeight: 600, color: color.fg },
})

const views = [
	{ value: "list", label: "List", icon: "☰" },
	{ value: "board", label: "Board", icon: "▦" },
	{ value: "timeline", label: "Timeline", icon: "▭" },
]

const Message = UiSchema.TaggedEnum({ PickedView: { value: Schema.String } })

export const ViewSwitcher = Html.component({
	name: "ViewSwitcher",
	model: Schema.Struct({ view: Schema.String }),
	message: Message,
}).make({
	init: () => ({ view: "board" }),
	update: { PickedView: ($, { value }) => $.evolve({ view: value }) },
	view: (h, { view }) =>
		h.div.attrs(sx(styles.toolbar)).children(
			h.h3.attrs(sx(styles.heading)).children("Active issues"),
			SegmentedControl(h, { label: "View", value: view, options: views, onChange: (value) => Message.PickedView({ value }) }),
		),
})

export const example = { title: "Switching views" }
