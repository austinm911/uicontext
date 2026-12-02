import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Button } from "../../../../registry/button.ts"

const Message = UiSchema.TaggedEnum({ ClickedSave: {} })

export const SaveButton = (h: Html.H<typeof Message.Type>) =>
	Button(h, { variant: "outline" })
		.on("click", Message.ClickedSave())
		.children("Save changes")
