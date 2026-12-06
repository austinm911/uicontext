import type { Item } from "../../../../src/Property.ts"
import { aleksandra, christopher, j, fox, longUrl, longTitle, germanLabel } from "./worst-data.ts"

/** Issues for the record views, with the issue fields from issues.ts; status, labels and estimates stretched. */
export const worstIssues: ReadonlyArray<Item> = [
	{ id: "w1", prefix: "ENG-10482", title: longTitle, values: { status: "doing", priority: "urgent", assignee: "christopher", labels: ["bug", "feature", "design"], estimate: 1284, due: "2026-12-04", customer: ["northwind"], impact: 3 } },
	{ id: "w2", prefix: "ENG-7", title: "x", values: { status: "todo", priority: null, assignee: "j", labels: [], estimate: null, due: null, customer: [], impact: null } },
	{ id: "w3", prefix: "ENG-10483", title: longUrl, values: { status: "review", priority: "low", assignee: "aleksandra", labels: ["bug"], estimate: 0, due: "2024-01-01", customer: ["halcyon"], impact: 1 } },
	{ id: "w4", prefix: "ENG-10484", title: "顧客の請求書でPDFの会社名が切れる問題 🧾", values: { status: "todo", priority: "medium", assignee: "fox", labels: ["design"], estimate: 1, due: "2026-12-01", customer: [], impact: 2 } },
	{ id: "w5", prefix: "ENG-10485", title: germanLabel, values: { status: "done", priority: "high", assignee: "ngoc-han", labels: ["feature"], estimate: 1000000, due: null, customer: ["bluebird"], impact: 3 } },
]
