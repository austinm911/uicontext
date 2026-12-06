import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { Calendar } from "../../../../src/Calendar.ts"
import { Item, Value } from "../../../../src/Property.ts"
import { only } from "../../../../src/Emit.ts"
import { sx } from "../../../../src/Sx.ts"
import { applyEdit, issueFields } from "../_shared/issues.ts"
import { germanLabel, longTitle, longUrl, worstPeople } from "../_shared/worst-data.ts"

const styles = stylex.create({ frame: { display: "flex", flexDirection: "column", minBlockSize: 640, inlineSize: "100%" } })

const fields = issueFields.map((f) => (f.key === "assignee" ? { ...f, options: worstPeople } : f))

const issue = (id: string, title: string, due: string | null, priority: string | null = "medium"): Item =>
	({ id, prefix: `ENG-${id}`, title, values: { status: "todo", priority, assignee: "christopher", labels: [], due } })

// 1,284 issues due on one day, a title longer than the day, a url and a German word with nowhere to
// break, Arabic and Japanese, one letter, one with no due date, one due years back and one years ahead
const records: ReadonlyArray<Item> = [
	issue("10482", longTitle, "2026-12-08", "urgent"),
	issue("10483", longUrl, "2026-12-09"),
	issue("10484", germanLabel, "2026-12-10"),
	issue("10485", "الفاتورة تقطع أسماء الشركات الطويلة", "2026-12-11"),
	issue("10486", "請求書の会社名が切れる 🧾", "2026-12-11", "low"),
	issue("10487", "x", "2026-12-31", null),
	issue("10488", "No due date yet", null),
	issue("10489", "Renew the 2024 certificate", "2024-01-01"),
	issue("10490", "Renew the 2099 certificate", "2099-12-31"),
	...Array.from({ length: 1284 }, (_, i) => issue(String(20_000 + i), `Acme follow-up ${i + 1}`, "2026-12-15", i % 2 === 0 ? "high" : "low")),
]

const Message = UiSchema.TaggedEnum({
	RequestedMonthIssues: { month: Schema.String },
	RequestedEditIssue: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
})

export const CalendarWorstCase = Html.component({
	name: "CalendarWorstCase",
	model: Schema.Struct({ month: Schema.String, records: Schema.Array(Item), outcomes: Schema.Array(Outcome) }),
	message: Message,
}).make({
	init: () => ({ month: "2026-12", records, outcomes: [] }),
	update: {
		RequestedMonthIssues: ($, { month }) => $.evolve({ month }),
		RequestedEditIssue: ($, { request, item, key, value }) =>
			$.evolve({
				records: (all) => all.map((r) => (r.id === item ? applyEdit(r, key, value) : r)),
				outcomes: (o) => [...o.slice(-10), { _tag: "Accepted", request }],
			}),
	},
	view: (h, { month, records, outcomes }) =>
		h.div.attrs(sx(styles.frame)).children(
			Calendar(h, {
				props: {
					label: "Issues",
					records,
					fields,
					view: { start: "due" },
					chip: ["priority"],
					month,
					today: "2026-12-01",
					outcomes,
					locale: "en-US",
					agentId: "calendar-worst",
				},
				onEmit: only({
					RequestedMonth: ({ month }) => Message.RequestedMonthIssues({ month }),
					RequestedEdit: (edit) => Message.RequestedEditIssue(edit),
				}),
			}),
		),
})

export const example = { title: "Worst case", stage: "fill" }
