import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { View, viewOf } from "../../../../src/domain/Record.ts"
import { Item, Value } from "../../../../src/Property.ts"
import { DataGrid } from "../../../../src/DataGrid.ts"
import { only } from "../../../../src/Emit.ts"
import { sx } from "../../../../src/Sx.ts"
import { applyEdit, issueFields, issueShortcuts } from "../_shared/issues.ts"
import { worstPeople } from "../_shared/worst-case.ts"
import { worstIssues } from "../_shared/worst-records.ts"

const styles = stylex.create({ frame: { blockSize: 400, inlineSize: "100%" } })

// people with long, one-letter, emoji and Chinese names, and an agent
const fields = issueFields.map((f) => (f.key === "assignee" ? { ...f, options: worstPeople } : f))

const statuses = ["todo", "doing", "review", "done"]

// the hard issues (a title longer than its column, a url, Japanese, a German word, estimates of 0 and
// a million, dates years off), one locked, then plain ones up to 10,000, so the grid draws only the rows in view
const records: ReadonlyArray<Item> = [
	...worstIssues.map((r, i) => (i === 2 ? { ...r, locked: "Imported from the billing system; change it there" } : i === 0 ? { ...r, note: "Reported by 1,284 customers this week", attention: true } : r)),
	...Array.from({ length: 10_000 - worstIssues.length }, (_, i): Item => ({
		id: `bulk-${i}`,
		prefix: `ENG-${20_000 + i}`,
		title: `Acme follow-up ${i + 1}`,
		values: { status: statuses[i % 4]!, priority: null, assignee: worstPeople[i % worstPeople.length]!.value, labels: [], estimate: i % 8, due: null, customer: [], impact: null },
	})),
]

const Message = UiSchema.TaggedEnum({
	RequestedEditIssue: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
	RequestedIssueView: { view: View },
})

export const DataGridWorstCase = Html.component({
	name: "DataGridWorstCase",
	model: Schema.Struct({ records: Schema.Array(Item), outcomes: Schema.Array(Outcome), view: View }),
	message: Message,
}).make({
	init: () => ({ records, outcomes: [], view: viewOf({}, "table") }),
	update: {
		RequestedEditIssue: ($, { request, item, key, value }) =>
			$.evolve({
				records: (all) => all.map((r) => (r.id === item ? applyEdit(r, key, value) : r)),
				outcomes: (o) => [...o.slice(-10), { _tag: "Accepted", request }],
			}),
		RequestedIssueView: ($, { view }) => $.evolve({ view }),
	},
	view: (h, { records, outcomes, view }) =>
		h.div.attrs(sx(styles.frame)).children(
			DataGrid(h, {
				props: {
					label: "Issues",
					records,
					fields,
					view,
					title: { label: "Issue", editable: true, width: 300 },
					shortcuts: issueShortcuts,
					resizable: true,
					movable: true,
					freezable: true,
					hideable: true,
					create: "New issue",
					outcomes,
				},
				onEmit: only({
					RequestedEdit: (edit) => Message.RequestedEditIssue(edit),
					RequestedView: ({ view }) => Message.RequestedIssueView({ view }),
				}),
			}),
		),
})

export const example = { title: "Worst case", stage: "fill" }
