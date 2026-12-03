import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { expandEvents } from "../../../../src/schedule/Events.ts"
import { TimeGrid, TimeGridView } from "../../../../src/schedule/TimeGrid.ts"
import { sx } from "../../../../src/Sx.ts"
import { hours, now, teamEvents, today, zone } from "../_shared/schedule.ts"

// Three days in New York with London's hours beside them, for a team split across the Atlantic.
// The working hours come from the same weekly hours a booking page uses, so lunch is shaded too.

const styles = stylex.create({ frame: { display: "flex", flexDirection: "column", blockSize: 600, inlineSize: "100%" } })

const Message = UiSchema.TaggedEnum({
	RequestedDateGrid: { date: Schema.String },
	RequestedViewGrid: { view: TimeGridView },
})

export const TwoZones = Html.component({
	name: "TwoZones",
	model: Schema.Struct({ date: Schema.String, view: TimeGridView }),
	message: Message,
}).make({
	init: () => ({ date: today, view: "3day" }),
	update: {
		RequestedDateGrid: ($, { date }) => $.evolve({ date }),
		RequestedViewGrid: ($, { view }) => $.evolve({ view }),
	},
	view: (h, { date, view }) =>
		h.div.attrs(sx(styles.frame)).children(TimeGrid(h, {
			props: {
				label: "Calendar with London",
				occurrences: expandEvents(teamEvents, "2026-11-25T00:00:00Z", "2026-12-25T00:00:00Z"),
				date,
				view,
				timeZone: zone,
				secondZone: "Europe/London",
				now,
				workingHours: hours.weekly,
				readOnly: "This calendar is read-only here",
				locale: "en-US",
				agentId: "time-grid-two-zones",
			},
			onEmit: {
				RequestedDate: ({ date: d }) => Message.RequestedDateGrid({ date: d }),
				RequestedView: ({ view: v }) => Message.RequestedViewGrid({ view: v }),
				RequestedCreate: () => undefined,
				RequestedChange: () => undefined,
				RequestedDelete: () => undefined,
				RequestedOpen: () => undefined,
			},
		})),
})

export const example = {
	title: "Two time zones, read-only",
	description: "New York's hours with London's beside them, lunch shaded from the working hours, and nothing to drag.",
	order: 2,
	stage: "fill",
}
