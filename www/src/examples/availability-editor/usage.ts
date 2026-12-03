import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Availability } from "../../../../src/schedule/Availability.ts"
import { AvailabilityEditor } from "../../../../src/schedule/AvailabilityEditor.ts"

const Message = UiSchema.TaggedEnum({ RequestedAvailability: { value: Availability } })

// store the whole value it asks for, and save it
export const Hours = (h: Html.H<typeof Message.Type>, value: Availability, now: string) =>
	AvailabilityEditor(h, { props: { value, now }, onEmit: { RequestedChange: ({ value: next }) => Message.RequestedAvailability({ value: next }) } })
