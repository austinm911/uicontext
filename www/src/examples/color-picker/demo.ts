import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ColorPicker } from "../../../../src/canvas/ColorPicker.ts"

const Message = UiSchema.TaggedEnum({ RequestedColor: { color: Schema.String, token: Schema.NullOr(Schema.String) } })

const tokens = [
	{ name: "color/accent", color: "#3D5AFE" },
	{ name: "color/ink", color: "#16181D" },
	{ name: "color/surface", color: "#F4F5F7" },
	{ name: "color/streak", color: "#FF8A3D" },
]
const swatches = [{ name: "Sun", color: "#FFD166" }, { name: "Hill", color: "#B8F2C9" }, { name: "Pink note", color: "#FFC8DD" }]

// The value, and the token it came from, belong to the app.
export const FillColor = Html.component({
	name: "FillColor",
	model: Schema.Struct({ color: Schema.String, token: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ color: "#3D5AFE", token: "color/accent" }),
	update: { RequestedColor: ($, { color, token }) => $.evolve({ color, token }) },
	view: (h, m) =>
		ColorPicker(h, {
			props: { value: m.color, token: m.token, swatches, tokens },
			onEmit: {
				RequestedColor: ({ color }) => Message.RequestedColor({ color, token: null }),
				RequestedToken: ({ token, color }) => Message.RequestedColor({ color, token }),
			},
		}),
})

export const example = { title: "Fill color", description: "Square and sliders, hex, RGB or HSL, the eyedropper, document colors and tokens." }
