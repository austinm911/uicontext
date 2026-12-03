import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Agenda } from "../../../../src/schedule/Agenda.ts"
import type { Occurrence } from "../../../../src/schedule/Events.ts"

const Message = UiSchema.TaggedEnum({ OpenedEvent: { occurrence: Schema.String } })

// the next two weeks; days with nothing are left out
export const Upcoming = (h: Html.H<typeof Message.Type>, occurrences: ReadonlyArray<Occurrence>, today: string, now: string) =>
	Agenda(h, { occurrences, from: today, days: 14, timeZone: "America/New_York", now, onOpen: (occurrence) => Message.OpenedEvent({ occurrence }) })
