import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { defaultDrawStyle, StylePanel, withStyle } from "../../../../src/canvas/StylePanel.ts"
import { DrawStyle } from "../../../../src/canvas/Viewport.ts"

const Message = UiSchema.TaggedEnum({ PickedStyle: { pick: Schema.Any } })

// The style new shapes take; with something selected, `styleChanges` applies the same pick to it.
export const BoardStyle = Html.component({
	name: "BoardStyle",
	model: Schema.Struct({ style: DrawStyle }),
	message: Message,
}).make({
	init: () => ({ style: defaultDrawStyle }),
	update: { PickedStyle: ($, { pick }) => $.evolve({ style: (s) => withStyle(s, pick) }) },
	view: (h, { style }) => StylePanel(h, { value: style, onPick: (pick) => Message.PickedStyle({ pick }), show: { route: true, sticky: true } }),
})

export const example = { title: "Board styles", description: "Color, fill, line, size, connector route and note color." }
