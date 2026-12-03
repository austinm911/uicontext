import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { expandEvents, type ScheduleEvent } from "../../../../src/schedule/Events.ts"
import { TimeGrid } from "../../../../src/schedule/TimeGrid.ts"

const Message = UiSchema.TaggedEnum({
	RequestedDateCalendar: { date: Schema.String },
	RequestedNewEvent: { start: Schema.String, end: Schema.String },
	RequestedMoveEvent: { occurrence: Schema.String, start: Schema.String, end: Schema.String },
})

export const Week = (h: Html.H<typeof Message.Type>, events: ReadonlyArray<ScheduleEvent>, date: string, now: string) =>
	TimeGrid(h, {
		props: {
			label: "Calendar",
			// repeats become one occurrence per day; give the grid the weeks around the one shown
			occurrences: expandEvents(events, "2026-12-01T00:00:00Z", "2026-12-20T00:00:00Z"),
			date,
			view: "week",
			timeZone: "America/New_York",
			now,
		},
		onEmit: {
			RequestedDate: ({ date }) => Message.RequestedDateCalendar({ date }),
			RequestedCreate: ({ start, end }) => Message.RequestedNewEvent({ start, end }),
			// move it at once with moveOccurrence; keep `previous` for an Undo
			RequestedChange: ({ occurrence, start, end }) => Message.RequestedMoveEvent({ occurrence, start, end }),
			RequestedOpen: () => undefined,
			RequestedDelete: () => undefined,
			RequestedView: () => undefined,
		},
	})
