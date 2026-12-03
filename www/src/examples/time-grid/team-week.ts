import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { addDays } from "../../../../src/dates/DateMath.ts"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { eventOf, expandEvents, moveOccurrence, removeOccurrence, ScheduleEvent } from "../../../../src/schedule/Events.ts"
import { TimeGrid, TimeGridView } from "../../../../src/schedule/TimeGrid.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { now, teamEvents, today, zone } from "../_shared/schedule.ts"

// A team's week. Drag on empty hours to add an event, drag one to move it, or drag its edges. Undo
// puts the last change back, from its button or Ctrl+Z (⌘Z on a Mac). From the keyboard, tab into
// the hours, move with the arrow keys and press Enter. Sofía's retro is hers, so it stays put.

const styles = stylex.create({
	frame: { display: "flex", flexDirection: "column", blockSize: 640, inlineSize: "100%" },
	undo: { display: "flex", alignItems: "center", gap: space.md, minBlockSize: 32, paddingInline: space.lg, fontSize: font.sm, color: color.muted },
	undoButton: {
		borderWidth: 0, padding: 0, backgroundColor: "transparent", color: color.fg, fontFamily: "inherit", fontSize: font.sm, fontWeight: 600,
		cursor: "pointer", textDecoration: "underline", textUnderlineOffset: 3,
	},
})

const Message = UiSchema.TaggedEnum({
	RequestedDateGrid: { date: Schema.String },
	RequestedViewGrid: { view: TimeGridView },
	RequestedCreateGrid: { start: Schema.String, end: Schema.String, allDay: Schema.Boolean },
	RequestedChangeGrid: { request: Schema.String, occurrence: Schema.String, start: Schema.String, end: Schema.String, previous: Schema.Struct({ start: Schema.String, end: Schema.String }) },
	RequestedDeleteGrid: { occurrence: Schema.String },
	RequestedOpenGrid: { occurrence: Schema.String },
	ClickedUndo: {},
	PressedUndoKey: {},
})

const Change = Schema.Struct({ title: Schema.String, occurrence: Schema.String, start: Schema.String, end: Schema.String })

const TeamWeekModel = Schema.Struct({
	date: Schema.String,
	view: TimeGridView,
	events: Schema.Array(ScheduleEvent),
	outcomes: Schema.Array(Outcome),
	/** each change's times before it, newest last */
	undo: Schema.Array(Change),
	next: Schema.Number,
	selected: Schema.NullOr(Schema.String),
})

const undone = (events: ReadonlyArray<ScheduleEvent>, change: typeof Change.Type | undefined) =>
	change === undefined ? events : moveOccurrence(events, change.occurrence, change.start, change.end)

export const TeamWeek = Html.component({ name: "TeamWeek", model: TeamWeekModel, message: Message }).make({
	init: () => ({ date: today, view: "week", events: teamEvents, outcomes: [], undo: [], next: 1, selected: null }),
	update: {
		RequestedDateGrid: ($, { date }) => $.evolve({ date }),
		RequestedViewGrid: ($, { view }) => $.evolve({ view }),
		RequestedCreateGrid: ($, { start, end, allDay }) =>
			$.evolve({
				next: (n) => n + 1,
				events: (events) => [...events, { id: `new-${$.model.next}`, title: "New event", start, end, timeZone: zone, color: "blue", ...(allDay ? { allDay } : {}) }],
			}),
		RequestedChangeGrid: ($, { request, occurrence, start, end, previous }) =>
			$.evolve({
				events: (events) => moveOccurrence(events, occurrence, start, end),
				outcomes: (o) => [...o.slice(-20), { _tag: "Accepted", request }],
				undo: (u) => [...u.slice(-20), { occurrence, title: eventOf($.model.events, occurrence)?.title ?? "event", ...previous }],
			}),
		RequestedDeleteGrid: ($, { occurrence }) => $.evolve({ events: (events) => removeOccurrence(events, occurrence) }),
		RequestedOpenGrid: ($, { occurrence }) => $.evolve({ selected: $.model.selected === occurrence ? null : occurrence }),
		ClickedUndo: ($) => $.evolve({ events: (events) => undone(events, $.model.undo.at(-1)), undo: (u) => u.slice(0, -1) }),
		PressedUndoKey: ($) => $.evolve({ events: (events) => undone(events, $.model.undo.at(-1)), undo: (u) => u.slice(0, -1) }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame))
			.on("keydown", ({ key, ctrl, meta, shift, editable }) => (key.toLowerCase() === "z" && (ctrl || meta) && !shift && !editable && model.undo.length > 0 ? Message.PressedUndoKey() : undefined), { preventDefault: true })
			.children(
				TimeGrid(h, {
					props: {
						label: "Team calendar",
						occurrences: expandEvents(model.events, `${addDays(model.date, -8)}T00:00:00Z`, `${addDays(model.date, 9)}T00:00:00Z`),
						date: model.date,
						view: model.view,
						timeZone: zone,
						now,
						weekStart: 1,
						locale: "en-US",
						outcomes: model.outcomes,
						selected: model.selected,
						agentId: "time-grid-team",
					},
					onEmit: {
						RequestedDate: ({ date }) => Message.RequestedDateGrid({ date }),
						RequestedView: ({ view }) => Message.RequestedViewGrid({ view }),
						RequestedCreate: (create) => Message.RequestedCreateGrid(create),
						RequestedChange: (change) => Message.RequestedChangeGrid(change),
						RequestedDelete: ({ occurrence }) => Message.RequestedDeleteGrid({ occurrence }),
						RequestedOpen: ({ occurrence }) => Message.RequestedOpenGrid({ occurrence }),
					},
				}),
				h.div.attrs({ "aria-live": "polite", ...sx(styles.undo) }).children(
					model.undo.length > 0 && [
						h.span.key("t").children(`Changed “${model.undo.at(-1)!.title}”`),
						h.button.key("b").attrs({ type: "button", "aria-keyshortcuts": "Control+Z Meta+Z", ...sx(styles.undoButton) }).on("click", Message.ClickedUndo()).children("Undo"),
					],
				),
			),
})

export const example = {
	title: "Team week",
	description: "Drag to add, move and resize, with Undo; arrow keys and Enter from the keyboard.",
	order: 1,
	stage: "fill",
}
