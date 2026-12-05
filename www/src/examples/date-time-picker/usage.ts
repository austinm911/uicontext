import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { DateTimePicker } from "../../../../src/DateTimePicker.ts"

const Message = UiSchema.TaggedEnum({
	PickedStart: { value: Schema.NullOr(Schema.String), timeZone: Schema.String, instant: Schema.NullOr(Schema.String) },
})

// store the instant to schedule with; keep the wall time and zone to show it again
export const Starts = (h: Html.H<typeof Message.Type>, start: string | null, zone: string, now: string) =>
	DateTimePicker(h, {
		props: { label: "Starts", value: start, timeZone: zone, now, zonePicker: true },
		onEmit: { RequestedChange: (picked) => Message.PickedStart(picked) },
	})
