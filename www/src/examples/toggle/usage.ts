import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Toggle } from "../../../../src/Toggle.ts"

const Message = UiSchema.TaggedEnum({ ClickedPin: {} })

// `pinned` lives in your Model; ClickedPin flips it
export const PinToggle = (h: Html.H<typeof Message.Type>, pinned: boolean) =>
	Toggle(h, { pressed: pinned }).on("click", Message.ClickedPin()).children("Pin")
