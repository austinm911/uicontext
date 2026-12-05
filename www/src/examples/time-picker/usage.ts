import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { TimePicker } from "../../../../src/TimePicker.ts"

const Message = UiSchema.TaggedEnum({ PickedReminder: { value: Schema.NullOr(Schema.String) } })

export const Reminder = (h: Html.H<typeof Message.Type>, at: string | null) =>
	TimePicker(h, {
		props: { label: "Remind me at", value: at, step: 15 },
		onEmit: { RequestedChange: ({ value }) => Message.PickedReminder({ value }) },
	})
