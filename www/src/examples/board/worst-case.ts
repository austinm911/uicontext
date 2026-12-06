import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { View, viewOf } from "../../../../src/domain/Record.ts"
import { Board } from "../../../../src/Board.ts"
import { Item, Value } from "../../../../src/Property.ts"
import { only } from "../../../../src/Emit.ts"
import { sx } from "../../../../src/Sx.ts"
import { applyEdit, issueFields, issueShortcuts } from "../_shared/issues.ts"
import { worstPeople } from "../_shared/worst-case.ts"
import { worstIssues } from "../_shared/worst-records.ts"

const styles = stylex.create({ frame: { blockSize: 460, inlineSize: "100%" } })

// people with long, one-letter, emoji and Chinese names, and an agent
const fields = issueFields.map((f) => (f.key === "assignee" ? { ...f, options: worstPeople } : f))

// the hard issues (a title longer than a card, a url, Japanese, a German word, every label at once,
// dates years off), one locked and one busy; In Progress three over its limit of one; Done empty
const records: ReadonlyArray<Item> = [
	...worstIssues.map((r, i) =>
		i === 0 ? { ...r, note: "Reported by 1,284 customers this week", attention: true }
		: i === 2 ? { ...r, locked: "Imported from the billing system; change it there" }
		: i === 3 ? { ...r, busy: "Relay Customer Escalations Assistant is writing a fix" }
		: i === 4 ? { ...r, values: { ...r.values, status: "doing" } }
		: r),
	...Array.from({ length: 2 }, (_, i): Item => ({
		id: `doing-${i}`,
		prefix: `ENG-${20_000 + i}`,
		title: i === 0 ? "x" : "طلب العميل: الفاتورة تقطع أسماء الشركات الطويلة",
		values: { status: "doing", priority: "low", assignee: null, labels: [], estimate: null, due: null, customer: [], impact: null },
	})),
	...Array.from({ length: 40 }, (_, i): Item => ({
		id: `todo-${i}`,
		prefix: `ENG-${30_000 + i}`,
		title: `Acme follow-up ${i + 1}`,
		values: { status: "todo", priority: null, assignee: worstPeople[i % worstPeople.length]!.value, labels: [], estimate: null, due: null, customer: [], impact: null },
	})),
]

const Message = UiSchema.TaggedEnum({
	RequestedEditIssue: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
	RequestedIssueView: { view: View },
})

export const BoardWorstCase = Html.component({
	name: "BoardWorstCase",
	model: Schema.Struct({ records: Schema.Array(Item), outcomes: Schema.Array(Outcome), view: View }),
	message: Message,
}).make({
	init: () => ({ records, outcomes: [], view: viewOf({ groupBy: "status" }, "board") }),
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
			Board(h, {
				props: {
					label: "Issues",
					records,
					fields,
					view,
					card: [{ key: "assignee", at: "corner" }, { key: "priority", iconOnly: true }, { key: "labels" }, { key: "estimate" }, { key: "due" }],
					shortcuts: issueShortcuts,
					limits: { doing: 1 },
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
