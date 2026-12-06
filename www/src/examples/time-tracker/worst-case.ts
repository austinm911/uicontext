import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { TimeEntry, TimeTracker, type TrackedProject } from "../../../../src/TimeTracker.ts"
import { germanLabel, longTitle, longUrl } from "../_shared/worst-case.ts"

// A timer left running since January 2025, so it reads in the thousands of hours; a long
// description and project, a link with nowhere to break, no description, Chinese and Arabic, a
// one-second entry, one that ran 31 hours, and one whose project was deleted.

const styles = stylex.create({ wrap: { display: "grid", gap: space.md, inlineSize: "min(100%, 44rem)" } })

const projects: ReadonlyArray<TrackedProject> = [
	{ id: "long", label: "Norddeutsche Kühl- und Tiefkühllogistik: website rebuild and migration", color: 1 },
	{ id: "de", label: germanLabel, color: 3 },
	{ id: "cn", label: "网站重建", color: 5 },
	{ id: "ar", label: "تطبيق الطلبات", color: 2 },
	{ id: "x", label: "x", color: "quiet" },
]

const entries: ReadonlyArray<TimeEntry> = [
	{ id: "e1", description: "Forgot to stop this one", project: "long", start: "2025-01-06T08:00:00Z", end: null },
	{ id: "e2", description: longTitle, project: "long", start: "2026-11-30T09:00:00Z", end: "2026-11-30T17:45:00Z" },
	{ id: "e3", description: longUrl, project: "de", start: "2026-11-30T18:00:00Z", end: "2026-11-30T18:20:00Z" },
	{ id: "e4", description: "", project: null, start: "2026-11-30T19:00:00Z", end: "2026-11-30T19:00:01Z" },
	{ id: "e5", description: "复核发票", project: "cn", start: "2026-11-27T01:00:00Z", end: "2026-11-27T02:30:00Z" },
	{ id: "e6", description: "مراجعة الفواتير", project: "ar", start: "2026-11-27T03:00:00Z", end: "2026-11-27T04:00:00Z" },
	{ id: "e7", description: "Database migration over the weekend", project: "x", start: "2026-11-21T08:00:00Z", end: "2026-11-22T15:00:00Z" },
	{ id: "e8", description: "Kickoff", project: "deleted-project", start: "2026-11-20T15:00:00Z", end: "2026-11-20T15:30:00Z" },
]

const Message = UiSchema.TaggedEnum({
	Started: { description: Schema.String, project: Schema.NullOr(Schema.String), start: Schema.String },
	Stopped: { id: Schema.String, end: Schema.String },
	Discarded: { id: Schema.String },
	Renamed: { id: Schema.String, description: Schema.String },
	Moved: { id: Schema.String, project: Schema.NullOr(Schema.String) },
	Deleted: { id: Schema.String },
})

export const TimeTrackerWorstCase = Html.component({
	name: "TimeTrackerWorstCase",
	model: Schema.Struct({ entries: Schema.Array(TimeEntry), next: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ entries, next: 9 }),
	update: {
		Started: ($, { description, project, start }) =>
			$.evolve({
				entries: [{ id: `e${$.model.next}`, description, project, start, end: null }, ...$.model.entries.map((e) => (e.end === null ? { ...e, end: start } : e))],
				next: $.model.next + 1,
			}),
		Stopped: ($, { id, end }) => $.evolve({ entries: $.model.entries.map((e) => (e.id === id ? { ...e, end } : e)) }),
		Discarded: ($, { id }) => $.evolve({ entries: $.model.entries.filter((e) => e.id !== id) }),
		Renamed: ($, { id, description }) => $.evolve({ entries: $.model.entries.map((e) => (e.id === id ? { ...e, description } : e)) }),
		Moved: ($, { id, project }) => $.evolve({ entries: $.model.entries.map((e) => (e.id === id ? { ...e, project } : e)) }),
		Deleted: ($, { id }) => $.evolve({ entries: $.model.entries.filter((e) => e.id !== id) }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			TimeTracker(h, {
				key: "time",
				props: { entries: model.entries, projects, timeZone: "UTC", id: "worst-time", locale: "en-US" },
				onEmit: {
					RequestedStart: (e) => Message.Started(e),
					RequestedStop: ({ id, end }) => Message.Stopped({ id, end }),
					RequestedDiscard: ({ id }) => Message.Discarded({ id }),
					RequestedRename: ({ id, description }) => Message.Renamed({ id, description }),
					RequestedMove: ({ id, project }) => Message.Moved({ id, project }),
					RequestedDelete: ({ id }) => Message.Deleted({ id }),
				},
			}),
		),
})

export const example = { title: "Worst case" }
