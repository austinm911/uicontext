import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { ActionToolbar } from "../../../../src/ActionToolbar.ts"

const Message = UiSchema.TaggedEnum({ Pressed: { value: Schema.String } })

export const FileActions = (h: Html.H<typeof Message.Type>) =>
	ActionToolbar(h, {
		label: "File",
		onPress: (value) => Message.Pressed({ value }),
		items: [{ value: "download", label: "Download" }, { value: "sharing", label: "Share" }, { kind: "separator" }, { value: "delete", label: "Delete", tone: "danger" }],
	})
