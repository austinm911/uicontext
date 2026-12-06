import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { TimeRow, Timesheet, type TimeProject } from "../../../../src/Timesheet.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longTitle } from "../_shared/worst-data.ts"
import { only } from "../../../../src/Emit.ts"

// A long project name and client, a German compound, Chinese and Arabic, a row whose project was
// deleted, one minute on a Monday, a day past 24 hours, a week of 102 hours against 40, and 30
// projects to add from.

const styles = stylex.create({ wrap: { display: "grid", gap: space.md, inlineSize: "min(100%, 60rem)" } })

const week = ["2026-03-02", "2026-03-03", "2026-03-04", "2026-03-05", "2026-03-06", "2026-03-07", "2026-03-08"]

const projects: ReadonlyArray<TimeProject> = [
	{ id: "long", name: longTitle, detail: "Norddeutsche Kühl- und Tiefkühllogistik GmbH", billable: true },
	{ id: "de", name: germanLabel, detail: "Internal" },
	{ id: "cn", name: "网站重建", detail: "王秀英", billable: true },
	{ id: "ar", name: "تدقيق إمكانية الوصول", detail: "مكتبة المدينة", billable: true },
	{ id: "x", name: "x" },
	...Array.from({ length: 25 }, (_, i) => ({ id: `p${i}`, name: `Project ${i + 1}`, detail: `Client ${i + 1}` })),
]

const entries: ReadonlyArray<TimeRow> = [
	{ id: "r1", project: "long", hours: [1 / 60, 23.75, 12, 12, 12, 8, 8] },
	{ id: "r2", project: "de", hours: [0, 4, 0, 0, 0, 0, 0] },
	{ id: "r3", project: "cn", hours: [0, 0, 6.5, 0, 0, 0, 0] },
	{ id: "r4", project: "ar", hours: [0, 0, 0, 8, 0, 0, 0] },
	{ id: "r5", project: "x", hours: [0, 0, 0, 0, 0, 0, 0] },
	{ id: "r6", project: "deleted-project-9f8e7d6c", hours: [0, 0, 0, 0, 8, 0, 0] },
]

const Message = UiSchema.TaggedEnum({ Edited: { entries: Schema.Array(TimeRow) } })

export const TimesheetWorstCase = Html.component({
	name: "TimesheetWorstCase",
	model: Schema.Struct({ entries: Schema.Array(TimeRow) }),
	message: Message,
}).make({
	init: () => ({ entries }),
	update: { Edited: ($, { entries }) => $.evolve({ entries }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			Timesheet(h, {
				key: "week",
				props: { label: "Week of 2 March", days: week, projects, value: model.entries, previous: [], target: 40, id: "worst-timesheet", locale: "en-GB" },
				onEmit: only({ RequestedChange: ({ value }) => Message.Edited({ entries: value }) }),
			}),
		),
})

export const example = { title: "Worst case" }
