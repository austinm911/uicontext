import { defaultView, type Item, type SavedView } from "../../../domain/Record.ts"

// The sample workspace the in-memory service starts from. Delete this file once your backend serves
// real issues.

const rows = [
	["42", "Recover drafts after a tab closes", "started", "high", "bug", "maya", 3, "2026-12-04"],
	["41", "Rate-limit invite emails per workspace", "planned", "high", "infra", null, null, "2026-12-06"],
	["39", "Add reminders to saved views", "started", "normal", "product", "noor", 5, "2026-12-11"],
	["37", "Show who changed a field in its history", "planned", "normal", "product", "elliot", 2, null],
	["35", "Retry deliveries after rate limits", "started", "high", "infra", "elliot", 3, "2026-12-05"],
	["34", "Audit keyboard support for the command menu", "planned", "normal", "product", "maya", 2, "2026-12-15"],
	["33", "Board columns lose scroll position after an edit", "planned", "high", "bug", null, null, null],
	["32", "Allow exports to keep the current filters", "planned", "normal", "product", "noor", 3, null],
	["30", "Cache avatars between sessions", "planned", "low", "infra", "elliot", 1, null],
	["28", "Group workspace events by day", "planned", "low", "product", "elliot", 2, "2026-12-19"],
	["27", "Restore focus after changing a status", "done", "normal", "bug", "maya", 1, "2026-11-27"],
	["24", "Paste a list of emails into the invite dialog", "done", "low", "product", "noor", 2, "2026-11-25"],
	["21", "Move scheduled jobs to the shared queue", "done", "normal", "infra", "noor", 5, "2026-11-20"],
] as const

export const seedIssues: ReadonlyArray<Item> = rows.map(([id, title, status, priority, label, assignee, estimate, due]) => ({
	id, prefix: `ENG-${id}`, title, values: { status, priority, label, assignee, estimate, due },
}))

export const seedDescriptions: Readonly<Record<string, string>> = {
	"42": "Keep the latest draft available when a tab closes unexpectedly. Restore it the next time the same record opens and let people discard it if they want to start over.",
	"39": "Let workspace members receive a reminder for a saved view without recreating its filters.",
	"35": "Retry the delivery using the receiver’s backoff window. Record the final outcome in run history.",
	"33": "Moving a card to another column scrolls every column back to the top. Keep each column’s scroll position across edits.",
}

const columns = { hidden: ["due"] }
export const seedViews: ReadonlyArray<SavedView> = [
	{ id: "all", label: "All issues", shared: true, view: defaultView("list", { groupBy: "status", sort: [{ key: "priority", direction: "asc" }], ...columns }) },
	{ id: "mine", label: "My issues", view: defaultView("list", {
		groupBy: "status", ...columns,
		filter: { match: "all", conditions: [{ key: "assignee", op: "is", value: ["maya"] }] },
	}) },
	{ id: "triage", label: "Triage", shared: true, view: defaultView("list", {
		sort: [{ key: "priority", direction: "asc" }],
		filter: { match: "any", conditions: [{ key: "assignee", op: "isEmpty", value: null }, { key: "estimate", op: "isEmpty", value: null }] },
	}) },
	{ id: "board", label: "Board", shared: true, view: defaultView("board", { groupBy: "status", hidden: ["due", "estimate"] }) },
]
