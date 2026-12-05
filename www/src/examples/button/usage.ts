import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Button } from "../../../../src/Button.ts"

const Message = UiSchema.TaggedEnum({ ClickedSave: {} })

export const SaveButton = (h: Html.H<typeof Message.Type>) =>
	Button(h, { tone: "primary" })
		.on("click", Message.ClickedSave())
		.children("Save changes")
