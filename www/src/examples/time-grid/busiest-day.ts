import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { expandEvents, moveOccurrence, ScheduleEvent } from "../../../../src/schedule/Events.ts"
import { TimeGrid } from "../../../../src/schedule/TimeGrid.ts"
import { sx } from "../../../../src/Sx.ts"
import { busyDay, now, today, zone } from "../_shared/schedule.ts"

// The most a day should hold: thirty calls, three at a time, some long enough to overlap the next
// three, and titles that need several lines. Columns share the width and each block keeps its title
// readable for as long as its height allows.

const styles = stylex.create({ frame: { display: "flex", flexDirection: "column", blockSize: 640, inlineSize: "100%" } })

const Message = UiSchema.TaggedEnum({
	RequestedChangeGrid: { occurrence: Schema.String, start: Schema.String, end: Schema.String },
})

export const BusiestDay = Html.component({
	name: "BusiestDay",
	model: Schema.Struct({ events: Schema.Array(ScheduleEvent) }),
	message: Message,
}).make({
	init: () => ({ events: busyDay }),
	update: {
		RequestedChangeGrid: ($, { occurrence, start, end }) => $.evolve({ events: (events) => moveOccurrence(events, occurrence, start, end) }),
	},
	view: (h, { events }) =>
		h.div.attrs(sx(styles.frame)).children(TimeGrid(h, {
			props: {
				label: "A crowded day",
				occurrences: expandEvents(events, "2026-12-07T00:00:00Z", "2026-12-10T00:00:00Z"),
				date: today,
				view: "day",
				timeZone: zone,
				now,
				scrollTo: 7 * 60,
				locale: "en-US",
				controls: false,
				agentId: "time-grid-busiest",
			},
			onEmit: {
				RequestedDate: () => undefined,
				RequestedView: () => undefined,
				RequestedCreate: () => undefined,
				RequestedChange: ({ occurrence, start, end }) => Message.RequestedChangeGrid({ occurrence, start, end }),
				RequestedDelete: () => undefined,
				RequestedOpen: () => undefined,
			},
		})),
})

export const example = {
	title: "Thirty events in a day",
	description: "Clashes three deep, long titles and calls that overlap the next: the worst a day should look.",
	order: 3,
	stage: "fill",
}
