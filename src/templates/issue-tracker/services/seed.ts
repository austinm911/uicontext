import type { Actor } from "../../../domain/Actor.ts"
import { defaultView, type Item, type SavedView } from "../../../domain/Record.ts"
import type { ActivityEntry } from "../../../kit/Activity.ts"
import { type Block, fromMarkdown } from "../../../kit/Blocks.ts"
import type { CommentThread } from "../../../kit/Comments.ts"
import type { SampleTime } from "../../shared/sample.ts"
import { issueFields, members } from "../domain/Issue.ts"

// The sample workspace the in-memory service starts from. Times are written as of `sampleNow` and
// moved to when the service starts, so the demo always reads fresh. Delete this file once your
// backend serves real issues.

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

export const seedIssues = (time: SampleTime): ReadonlyArray<Item> => rows.map(([id, title, status, priority, label, assignee, estimate, due]) => ({
	id, prefix: `ENG-${id}`, title, values: { status, priority, label, assignee, estimate, due: due === null ? null : time.day(due) },
}))

const markdown: Readonly<Record<string, string>> = {
	"42": "Keep the latest draft when a tab closes unexpectedly. Restore it the next time the same record opens, and let people discard it to start over.\n\n## Done when\n\n- [x] Drafts save every few seconds\n- [ ] Reopening the record offers the draft\n- [ ] Discard removes it for good",
	"39": "Let members get a reminder for a saved view without recreating its filters.",
	"35": "Retry the delivery in the receiver’s backoff window. Record the final outcome in run history.\n\n> Receivers send `Retry-After` in seconds or as a date. Handle both.",
	"33": "Moving a card to another column scrolls every column back to the top. Keep each column’s scroll position across edits.",
}

/** Descriptions as blocks, with ids that stay the same between loads. */
export const seedDescriptions: Readonly<Record<string, ReadonlyArray<Block>>> = Object.fromEntries(Object.entries(markdown).map(([id, source]) => {
	let n = 0
	return [id, fromMarkdown(source, () => `eng-${id}-b${n++}`)]
}))

const person = (id: string): Actor => members.find((m) => m.id === id)!
const ring = (value: string) => {
	const option = issueFields[0]!.options!.find((o) => o.value === value)!
	return { label: option.label, ...(option.glyph === undefined ? {} : { glyph: option.glyph }) }
}

export const seedThreads = (time: SampleTime): Readonly<Record<string, ReadonlyArray<CommentThread>>> => ({
	"42": [
		{ id: "t42-1", comments: [
			{ id: "c42-1", actor: person("elliot"), at: time.instant("2026-11-29T16:20:00.000Z"), body: "Do we keep one draft per record, or one per person per record?" },
			{ id: "c42-2", actor: person("maya"), at: time.instant("2026-11-29T17:05:00.000Z"), body: "One per person. Two people editing the same record shouldn’t see each other’s drafts.", mine: true },
		] },
		{ id: "t42-2", comments: [
			{ id: "c42-3", actor: person("noor"), at: time.instant("2026-11-30T12:58:00.000Z"), body: "@Maya Chen the save interval feels long on slow connections. Can we save on blur too?" },
		] },
	],
	"35": [
		{ id: "t35-1", comments: [
			{ id: "c35-1", actor: person("noor"), at: time.instant("2026-11-30T09:40:00.000Z"), body: "Two receivers send `Retry-After` as a date. The parser only reads seconds." },
		] },
	],
})

export const seedActivity = (time: SampleTime): Readonly<Record<string, ReadonlyArray<ActivityEntry>>> => ({
	"42": [
		{ id: "a42-1", actor: person("elliot"), action: "created the issue", at: time.instant("2026-11-28T10:12:00.000Z") },
		{ id: "a42-2", actor: person("elliot"), action: "assigned", to: { label: "Maya Chen" }, at: time.instant("2026-11-28T10:13:00.000Z") },
		{ id: "a42-3", actor: person("maya"), action: "changed the status", from: ring("planned"), to: ring("started"), at: time.instant("2026-11-30T08:30:00.000Z") },
	],
	"35": [
		{ id: "a35-1", actor: person("noor"), action: "created the issue", at: time.instant("2026-11-26T15:00:00.000Z") },
		{ id: "a35-2", actor: person("elliot"), action: "changed the status", from: ring("planned"), to: ring("started"), at: time.instant("2026-11-29T11:00:00.000Z") },
	],
})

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
