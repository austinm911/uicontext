import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Value } from "../../../../src/domain/Record.ts"
import { Calendar } from "../../../../src/kit/Calendar.ts"
import { expandEvents, moveOccurrence, ScheduleEvent } from "../../../../src/schedule/Events.ts"
import { monthRecords, movedToDay } from "../../../../src/schedule/Month.ts"
import { sx } from "../../../../src/Sx.ts"
import { now, teamEvents, zone } from "../_shared/schedule.ts"

// A month of events: `monthRecords` turns occurrences into records the Calendar places by their
// start, with each event's color as a swatch. Drag one to another day and `movedToDay` keeps its
// clock time and length; a stand-up moved this way moves that day only.

const styles = stylex.create({ frame: { display: "flex", flexDirection: "column", minBlockSize: 640, inlineSize: "100%" } })

const Message = UiSchema.TaggedEnum({
	RequestedMonthCalendar: { month: Schema.String },
	RequestedEditEvent: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
})

export const EventsByMonth = Html.component({
	name: "EventsByMonth",
	model: Schema.Struct({ month: Schema.String, events: Schema.Array(ScheduleEvent) }),
	message: Message,
}).make({
	init: () => ({ month: "2026-12", events: teamEvents }),
	update: {
		RequestedMonthCalendar: ($, { month }) => $.evolve({ month }),
		RequestedEditEvent: ($, { item, key, value }) => {
			const o = expandEvents($.model.events, `${$.model.month}-01T00:00:00Z`, "2027-03-01T00:00:00Z").find((x) => x.id === item)
			if (o === undefined || key !== "start" || typeof value !== "string") return $.model
			const to = movedToDay(o, value, zone)
			return $.evolve({ events: (events) => moveOccurrence(events, item, to.start, to.end) })
		},
	},
	view: (h, { month, events }) => {
		const { records, fields } = monthRecords(expandEvents(events, `${month}-01T00:00:00Z`, "2027-03-01T00:00:00Z").filter((o) => (o.allDay === true ? o.start : o.start.slice(0, 7)) >= month), zone)
		return h.div.attrs(sx(styles.frame)).children(Calendar(h, {
			props: { label: "Events", records, fields, view: { start: "start" }, chip: ["color"], month, today: now.slice(0, 10), perDay: 4, locale: "en-US", agentId: "calendar-events" },
			onEmit: {
				RequestedMonth: ({ month: m }) => Message.RequestedMonthCalendar({ month: m }),
				RequestedEdit: (edit) => Message.RequestedEditEvent(edit),
				RequestedOpen: () => undefined,
				RequestedCreate: () => undefined,
				RequestedAction: () => undefined,
				RequestedReorder: () => undefined,
				RequestedView: () => undefined,
				Selected: () => undefined,
			},
		}))
	},
})

export const example = {
	title: "Events by month",
	description: "Calendar events on the month, colored, moved by dragging to another day.",
	order: 4,
	stage: "fill",
	uses: "time-grid",
}
