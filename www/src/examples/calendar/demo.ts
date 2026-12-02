import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { Calendar } from "../../../../src/kit/Calendar.ts"
import { Item, Value } from "../../../../src/kit/Property.ts"
import { sx } from "../../../../src/Sx.ts"
import { Toaster } from "../../../../src/Toast.ts"
import { applyEdit, issueFields, issues } from "../_shared/issues.ts"

// The backlog by due date. Drag an issue to another day, or focus it and press Alt with an arrow
// key. The app here won't put a due date on a weekend, so that move is refused and the issue goes
// back. Press a day's number to add an issue due that day.

const styles = stylex.create({
	frame: { display: "flex", flexDirection: "column", minBlockSize: 640, inlineSize: "100%" },
})

const Message = UiSchema.TaggedEnum({
	RequestedMonthIssues: { month: Schema.String },
	RequestedEditIssue: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
	RequestedNewIssue: { due: Schema.String },
})

const weekend = (day: string) => [0, 6].includes(new Date(`${day.slice(0, 10)}T00:00:00Z`).getUTCDay())

export const IssueCalendar = Html.component({
	name: "IssueCalendar",
	model: Schema.Struct({ month: Schema.String, records: Schema.Array(Item), outcomes: Schema.Array(Outcome), next: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ month: "2026-12", records: issues, outcomes: [], next: 145 }),
	update: {
		RequestedMonthIssues: ($, { month }) => $.evolve({ month }),
		RequestedEditIssue: ($, { request, item, key, value }) =>
			key === "due" && typeof value === "string" && weekend(value)
				? $.evolve({ outcomes: (o) => [...o.slice(-10), { _tag: "Refused", request, reason: "Due dates fall on working days." }] })
				: $.evolve({
						records: (records) => records.map((r) => (r.id === item ? applyEdit(r, key, value) : r)),
						outcomes: (o) => [...o.slice(-10), { _tag: "Accepted", request }],
					}),
		// a real app opens a new issue with the day filled in; this one adds a draft
		RequestedNewIssue: ($, { due }) =>
			$.evolve({
				next: (n) => n + 1,
				records: (records) => [
					...records,
					{ id: `eng-${$.model.next}`, prefix: `ENG-${$.model.next}`, title: "New issue", values: { status: "todo", due } },
				],
			}),
	},
	view: (h, { month, records, outcomes }) =>
		Toaster(h, {
			children: [
				h.div.attrs(sx(styles.frame)).children(
					Calendar(h, {
						props: {
							label: "Issues",
							records,
							fields: issueFields,
							view: { start: "due" },
							chip: ["priority"],
							month,
							today: "2026-12-01",
							create: "New issue",
							outcomes,
							locale: "en-US",
							agentId: "calendar-issues",
						},
						onEmit: {
							RequestedMonth: ({ month }) => Message.RequestedMonthIssues({ month }),
							RequestedEdit: (edit) => Message.RequestedEditIssue(edit),
							RequestedCreate: ({ values }) => {
								const due = values?.["due"]
								return typeof due === "string" ? Message.RequestedNewIssue({ due }) : undefined
							},
							RequestedOpen: () => undefined,
							RequestedAction: () => undefined,
							RequestedReorder: () => undefined,
							RequestedView: () => undefined,
							Selected: () => undefined,
						},
					}),
				),
			],
		}),
})

export const example = {
	title: "Due dates",
	description: "Drag an issue to another day, or press Alt and an arrow key. A weekend is refused and the issue goes back. Press a day's number to add one.",
	stage: "fill",
}
