import type { Item, Property } from "../../../src/kit/Property.ts"
import { color } from "../../../src/tokens.stylex.ts"

// One set of issues for every record view: the list, the board, the data grid and the detail all
// take the same `items` and `properties`, so switching views is switching components.

export const people = [
	{ value: "ada", label: "Ada Lovelace", glyph: { _tag: "Person" as const, id: "ada", name: "Ada Lovelace", agent: false } },
	{ value: "grace", label: "Grace Hopper", glyph: { _tag: "Person" as const, id: "grace", name: "Grace Hopper", agent: false } },
	{ value: "alan", label: "Alan Turing", glyph: { _tag: "Person" as const, id: "alan", name: "Alan Turing", agent: false } },
	{ value: "scout", label: "Scout", glyph: { _tag: "Person" as const, id: "scout", name: "Scout", agent: true } },
]

export const issueFields: ReadonlyArray<Property> = [
	{
		key: "status",
		label: "Status",
		kind: "select",
		options: [
			{ value: "todo", label: "Todo", glyph: { _tag: "Ring", color: color.muted, progress: 0, label: "Todo" } },
			{ value: "doing", label: "In Progress", glyph: { _tag: "Ring", color: color.caution, progress: 0.5, label: "In Progress" } },
			{ value: "review", label: "In Review", glyph: { _tag: "Ring", color: color.success, progress: 0.75, label: "In Review" } },
			{ value: "done", label: "Done", glyph: { _tag: "Ring", color: color.done, progress: 1, mark: "check", label: "Done" } },
		],
	},
	{
		key: "priority",
		label: "Priority",
		kind: "select",
		empty: "No priority",
		options: [
			{ value: "urgent", label: "Urgent", glyph: { _tag: "Bars", level: 3, alert: true, label: "Urgent" } },
			{ value: "high", label: "High", glyph: { _tag: "Bars", level: 3, label: "High" } },
			{ value: "medium", label: "Medium", glyph: { _tag: "Bars", level: 2, label: "Medium" } },
			{ value: "low", label: "Low", glyph: { _tag: "Bars", level: 1, label: "Low" } },
		],
	},
	{ key: "assignee", label: "Assignee", kind: "person", empty: "No assignee", options: people },
	{
		key: "labels",
		label: "Labels",
		kind: "multiSelect",
		options: [
			{ value: "bug", label: "Bug", glyph: { _tag: "Swatch", color: color.danger } },
			{ value: "feature", label: "Feature", glyph: { _tag: "Swatch", color: color.info } },
			{ value: "design", label: "Design", glyph: { _tag: "Swatch", color: color.agent } },
		],
	},
	{ key: "estimate", label: "Estimate", kind: "number", empty: "No estimate" },
	{ key: "due", label: "Due", kind: "date" },
]

const issue = (n: number, title: string, values: Item["values"], extra: Partial<Item> = {}): Item => ({
	id: `eng-${n}`,
	prefix: `ENG-${n}`,
	title,
	values,
	...extra,
})

export const issues: ReadonlyArray<Item> = [
	issue(142, "Sign-in link expires before the email arrives", { status: "doing", priority: "urgent", assignee: "ada", labels: ["bug"], estimate: 3, due: "2026-12-04" }),
	issue(139, "Keyboard shortcuts for triage", { status: "todo", priority: "high", assignee: "grace", labels: ["feature"], estimate: 5, due: "2026-12-11" }),
	issue(137, "Export drops the last row of a filtered view", { status: "review", priority: "high", assignee: "alan", labels: ["bug"], estimate: 2, due: "2026-12-03" }),
	issue(135, "Draft release notes for 2.4", { status: "doing", priority: "medium", assignee: "scout", labels: [], estimate: 1, due: "2026-12-06" }, { busy: "Scout is writing" }),
	issue(131, "Empty states for saved views", { status: "todo", priority: "medium", assignee: "ada", labels: ["design"], estimate: 3, due: null }),
	issue(128, "Notifications arrive twice on mobile", { status: "todo", priority: "low", assignee: null, labels: ["bug"], estimate: null, due: null }),
	issue(126, "Bulk move issues between teams", { status: "review", priority: "medium", assignee: "grace", labels: ["feature"], estimate: 8, due: "2026-12-09" }),
	issue(121, "Webhook retries with backoff", { status: "done", priority: "high", assignee: "alan", labels: ["feature"], estimate: 5, due: "2026-11-27" }),
	issue(118, "Dark mode contrast on badges", { status: "done", priority: "low", assignee: "ada", labels: ["design"], estimate: 1, due: "2026-11-24" }),
]
