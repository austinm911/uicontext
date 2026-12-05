import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Picker } from "../../../../src/Picker.ts"
import { statuses } from "./options.ts"

const Message = UiSchema.TaggedEnum({ PickedStatus: { value: Schema.String } })

export const StatusPicker = (h: Html.H<typeof Message.Type>, status: string) =>
	Picker(h, {
		props: { name: "Status", options: statuses, selected: status, empty: statuses[0]! },
		onEmit: { RequestedChange: ({ value }) => Message.PickedStatus({ value }) },
	})
