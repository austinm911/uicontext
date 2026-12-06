import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { View, viewOf } from "../../../../src/domain/Record.ts"
import { Item, Value } from "../../../../src/Property.ts"
import { RecordList } from "../../../../src/RecordList.ts"
import { only } from "../../../../src/Emit.ts"
import { sx } from "../../../../src/Sx.ts"
import { applyEdit, issueFields, issueShortcuts } from "../_shared/issues.ts"
import { worstPeople } from "../_shared/worst-case.ts"
import { worstIssues } from "../_shared/worst-records.ts"

const styles = stylex.create({ frame: { blockSize: 420, inlineSize: "100%" } })

// people with long, one-letter, emoji and Chinese names, and an agent
const fields = issueFields.map((f) => (f.key === "assignee" ? { ...f, options: worstPeople } : f))

// the hard issues (a title longer than the row, a url, Japanese, a German word, estimates of 0 and a
// million, dates years off), one locked and one busy, then plain ones up to 10,000 in one group
const records: ReadonlyArray<Item> = [
	...worstIssues.map((r, i) =>
		i === 0 ? { ...r, note: "Reported by 1,284 customers this week", attention: true }
		: i === 2 ? { ...r, locked: "Imported from the billing system; change it there" }
		: i === 3 ? { ...r, busy: "Relay Customer Escalations Assistant is writing a fix" }
		: r),
	...Array.from({ length: 10_000 - worstIssues.length }, (_, i): Item => ({
		id: `bulk-${i}`,
		prefix: `ENG-${20_000 + i}`,
		title: `Acme follow-up ${i + 1}`,
		values: { status: "todo", priority: null, assignee: worstPeople[i % worstPeople.length]!.value, labels: [], estimate: null, due: null, customer: [], impact: null },
	})),
]

const Message = UiSchema.TaggedEnum({
	RequestedEditIssue: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
	RequestedIssueView: { view: View },
})

export const RecordListWorstCase = Html.component({
	name: "RecordListWorstCase",
	model: Schema.Struct({ records: Schema.Array(Item), outcomes: Schema.Array(Outcome), view: View }),
	message: Message,
}).make({
	init: () => ({ records, outcomes: [], view: viewOf({ groupBy: "status" }, "list") }),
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
			RecordList(h, {
				props: {
					label: "Issues",
					records,
					fields,
					view,
					columns: [
						{ key: "priority", at: "start", iconOnly: true },
						{ key: "status", at: "start", iconOnly: true },
						{ key: "labels" },
						{ key: "estimate" },
						{ key: "due" },
						{ key: "assignee", iconOnly: true },
					],
					shortcuts: issueShortcuts,
					empty: { title: "No issues", hint: "Issues you create show up here." },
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
