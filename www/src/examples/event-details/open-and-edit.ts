import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { EventEditor, EventPopover } from "../../../../src/schedule/EventDetails.ts"
import { eventOf, expandEvents, removeOccurrence, ScheduleEvent } from "../../../../src/schedule/Events.ts"
import { TimeGrid } from "../../../../src/schedule/TimeGrid.ts"
import { sx } from "../../../../src/Sx.ts"
import { now, team, teamEvents, zone } from "../_shared/schedule.ts"

// Press an event for its details beside it: when, how it repeats, where, the call link and who's
// coming. Edit opens the whole event; drag on empty time and the editor opens for a new one.

const styles = stylex.create({ frame: { display: "flex", flexDirection: "column", blockSize: 600, inlineSize: "100%" } })

const Message = UiSchema.TaggedEnum({
	RequestedOpenGrid: { occurrence: Schema.String },
	RequestedCreateGrid: { start: Schema.String, end: Schema.String },
	ClosedDetails: {},
	ClickedEdit: {},
	ClickedDelete: {},
	SavedEvent: { event: ScheduleEvent },
	ClosedEditor: {},
	RequestedDeleteSeries: { event: Schema.String },
})

const Editing = Schema.Struct({ event: ScheduleEvent, isNew: Schema.Boolean, key: Schema.Number })

export const OpenAndEdit = Html.component({
	name: "OpenAndEdit",
	model: Schema.Struct({ events: Schema.Array(ScheduleEvent), selected: Schema.NullOr(Schema.String), editing: Schema.NullOr(Editing), opened: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ events: teamEvents, selected: "review", editing: null, opened: 0 }),
	update: {
		RequestedOpenGrid: ($, { occurrence }) => $.evolve({ selected: $.model.selected === occurrence ? null : occurrence }),
		RequestedCreateGrid: ($, { start, end }) =>
			$.evolve({ editing: { event: { id: `new-${$.model.opened}`, title: "", start, end, timeZone: zone, color: "blue" }, isNew: true, key: $.model.opened + 1 }, opened: (n) => n + 1, selected: null }),
		ClosedDetails: ($) => $.evolve({ selected: null }),
		ClickedEdit: ($) => {
			const event = $.model.selected === null ? undefined : eventOf($.model.events, $.model.selected)
			return event === undefined ? $.model : $.evolve({ editing: { event, isNew: false, key: $.model.opened + 1 }, opened: (n) => n + 1, selected: null })
		},
		ClickedDelete: ($) => ($.model.selected === null ? $.model : $.evolve({ events: (events) => removeOccurrence(events, $.model.selected!), selected: null })),
		SavedEvent: ($, { event }) => $.evolve({
			events: (events) => (events.some((e) => e.id === event.id) ? events.map((e) => (e.id === event.id ? event : e)) : [...events, event]),
			editing: null,
		}),
		ClosedEditor: ($) => $.evolve({ editing: null }),
		RequestedDeleteSeries: ($, { event }) => $.evolve({ events: (events) => events.filter((e) => e.id !== event), editing: null }),
	},
	view: (h, model) => {
		const occurrences = expandEvents(model.events, "2026-12-01T00:00:00Z", "2026-12-20T00:00:00Z")
		const selected = model.selected === null ? undefined : occurrences.find((o) => o.id === model.selected)
		const event = selected === undefined ? undefined : eventOf(model.events, selected.id)
		return h.div.attrs(sx(styles.frame)).children(
			TimeGrid(h, {
				props: { label: "Calendar", occurrences, date: "2026-12-07", view: "3day", timeZone: zone, now, selected: model.selected, locale: "en-US", agentId: "event-details-grid" },
				onEmit: {
					RequestedOpen: ({ occurrence }) => Message.RequestedOpenGrid({ occurrence }),
					RequestedCreate: ({ start, end }) => Message.RequestedCreateGrid({ start, end }),
					RequestedDate: () => undefined,
					RequestedView: () => undefined,
					RequestedChange: () => undefined,
					RequestedDelete: () => undefined,
				},
			}),
			selected !== undefined && event !== undefined && EventPopover(h, {
				open: true, occurrence: selected, event, timeZone: zone, locale: "en-US",
				onClose: Message.ClosedDetails(), onEdit: Message.ClickedEdit(), onDelete: Message.ClickedDelete(),
			}),
			model.editing !== null && EventEditor(h, {
				key: `editor-${model.editing.key}`,
				props: { initial: model.editing.event, isNew: model.editing.isNew, open: true, now, locale: "en-US", people: team.map((p) => ({ id: p.id, name: p.name, email: p.email })) },
				onEmit: {
					RequestedSave: ({ event: saved }) => Message.SavedEvent({ event: saved }),
					RequestedClose: () => Message.ClosedEditor(),
					RequestedDelete: ({ event: id }) => Message.RequestedDeleteSeries({ event: id }),
				},
			}),
		)
	},
})

export const example = {
	title: "Open, edit and add",
	description: "Details beside the event, the whole event in a dialog, and a new one from a drag.",
	order: 1,
	stage: "fill",
}
