import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Button, Toggle } from "../../../../src/Button.ts"

const Message = UiSchema.TaggedEnum({ ClickedSave: {}, ClickedPin: {} })

// `pinned` lives in your Model; ClickedPin flips it
export const Actions = (h: Html.H<typeof Message.Type>, pinned: boolean) => [
	Button(h, { tone: "primary" }).on("click", Message.ClickedSave()).children("Save changes"),
	Toggle(h, { pressed: pinned }).on("click", Message.ClickedPin()).children("Pin"),
]
