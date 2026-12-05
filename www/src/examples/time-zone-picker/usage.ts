import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { TimeZonePicker } from "../../../../src/TimeZonePicker.ts"

const Message = UiSchema.TaggedEnum({ PickedZone: { value: Schema.String } })

// `now` decides each zone's offset: Berlin is UTC+1 in winter and UTC+2 in summer
export const WorkspaceZone = (h: Html.H<typeof Message.Type>, zone: string, now: string) =>
	TimeZonePicker(h, {
		props: { label: "Time zone", value: zone, now },
		onEmit: { RequestedChange: ({ value }) => Message.PickedZone({ value }) },
	})
