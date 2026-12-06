import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { StylePanel } from "../../../../src/canvas/StylePanel.ts"
import type { DrawStyle } from "../../../../src/canvas/Viewport.ts"

const Message = UiSchema.TaggedEnum({ PickedStyle: { pick: Schema.Any } })

export const Style = (h: Html.H<typeof Message.Type>, style: DrawStyle) =>
	StylePanel(h, { value: style, onChange: (pick) => Message.PickedStyle({ pick }) })
