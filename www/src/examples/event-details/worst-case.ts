import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { EventEditor, EventPopover } from "../../../../src/schedule/EventDetails.ts"
import { eventOf, expandEvents, removeOccurrence, ScheduleEvent } from "../../../../src/schedule/Events.ts"
import { TimeGrid } from "../../../../src/schedule/TimeGrid.ts"
import { sx } from "../../../../src/Sx.ts"
import { only } from "../../../../src/Emit.ts"
import { now, zone } from "../_shared/schedule.ts"
import { worstEvents, worstGuests } from "../time-grid/worst-events.ts"

// The details of a fifteen-minute event with a long title, a link for its place and its call, a
// repeat on weekdays every other week until 2099, notes with a German compound, and 40 guests with hard
// names. Edit opens it whole; the others have no title, Chinese, Arabic and emoji.

const styles = stylex.create({ frame: { display: "flex", flexDirection: "column", blockSize: 600, inlineSize: "100%" } })

const Message = UiSchema.TaggedEnum({
	RequestedOpenGrid: { occurrence: Schema.String },
	ClosedDetails: {},
	ClickedEdit: {},
	ClickedDelete: {},
	SavedEvent: { event: ScheduleEvent },
	ClosedEditor: {},
	RequestedDeleteSeries: { event: Schema.String },
})

const Editing = Schema.Struct({ event: ScheduleEvent, key: Schema.Number })

export const EventDetailsWorstCase = Html.component({
	name: "EventDetailsWorstCase",
	model: Schema.Struct({ events: Schema.Array(ScheduleEvent), selected: Schema.NullOr(Schema.String), editing: Schema.NullOr(Editing), opened: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ events: worstEvents, selected: "long:2026-12-08", editing: null, opened: 0 }),
	update: {
		RequestedOpenGrid: ($, { occurrence }) => $.evolve({ selected: $.model.selected === occurrence ? null : occurrence }),
		ClosedDetails: ($) => $.evolve({ selected: null }),
		ClickedEdit: ($) => {
			const event = $.model.selected === null ? undefined : eventOf($.model.events, $.model.selected)
			return event === undefined ? $.model : $.evolve({ editing: { event, key: $.model.opened + 1 }, opened: (n) => n + 1, selected: null })
		},
		ClickedDelete: ($) => ($.model.selected === null ? $.model : $.evolve({ events: (events) => removeOccurrence(events, $.model.selected!), selected: null })),
		SavedEvent: ($, { event }) => $.evolve({ events: (events) => events.map((e) => (e.id === event.id ? event : e)), editing: null }),
		ClosedEditor: ($) => $.evolve({ editing: null }),
		RequestedDeleteSeries: ($, { event }) => $.evolve({ events: (events) => events.filter((e) => e.id !== event), editing: null }),
	},
	view: (h, model) => {
		const occurrences = expandEvents(model.events, "2026-11-01T00:00:00Z", "2027-01-31T00:00:00Z")
		const selected = model.selected === null ? undefined : occurrences.find((o) => o.id === model.selected)
		const event = selected === undefined ? undefined : eventOf(model.events, selected.id)
		return h.div.attrs(sx(styles.frame)).children(
			TimeGrid(h, {
				props: { label: "Calendar", occurrences, date: "2026-12-08", view: "3day", timeZone: zone, now, selected: model.selected, scrollTo: 8 * 60 + 30, locale: "en-US" },
				onEmit: only({ RequestedOpen: ({ occurrence }) => Message.RequestedOpenGrid({ occurrence }) }),
			}),
			selected !== undefined && event !== undefined && EventPopover(h, {
				open: true, occurrence: selected, event, timeZone: zone, locale: "en-US",
				onClose: Message.ClosedDetails(), onEdit: Message.ClickedEdit(), onDelete: Message.ClickedDelete(),
			}),
			model.editing !== null && EventEditor(h, {
				key: `editor-${model.editing.key}`,
				props: { initial: model.editing.event, isNew: false, open: true, now, locale: "en-US", people: worstGuests },
				onEmit: {
					RequestedSave: ({ event: saved }) => Message.SavedEvent({ event: saved }),
					RequestedClose: () => Message.ClosedEditor(),
					RequestedDelete: ({ event: id }) => Message.RequestedDeleteSeries({ event: id }),
				},
			}),
		)
	},
})

export const example = { title: "Worst case", stage: "fill" }
