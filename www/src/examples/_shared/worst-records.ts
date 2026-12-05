import type { ActivityEntry } from "../../../../src/kit/Activity.ts"
import type { ChannelMessage } from "../../../../src/kit/Channel.ts"
import type { CommentThread } from "../../../../src/kit/Comments.ts"
import type { Item } from "../../../../src/kit/Property.ts"
import type { RunSummary } from "../../../../src/kit/Runs.ts"
import type { SearchResult } from "../../../../src/kit/Search.ts"
import { aleksandra, christopher, jo, j, fox, bot, longEmail, longUrl, longFile, longTitle, germanLabel } from "./worst-case.ts"

// Records, comments, activity, runs, a channel and search results with the worst realistic data.

/** Issues for the record views, with the issue fields from issues.ts; status, labels and estimates stretched. */
export const worstIssues: ReadonlyArray<Item> = [
	{ id: "w1", prefix: "ENG-10482", title: longTitle, values: { status: "doing", priority: "urgent", assignee: "christopher", labels: ["bug", "feature", "design"], estimate: 1284, due: "2026-12-04", customer: ["northwind"], impact: 3 } },
	{ id: "w2", prefix: "ENG-7", title: "x", values: { status: "todo", priority: null, assignee: "j", labels: [], estimate: null, due: null, customer: [], impact: null } },
	{ id: "w3", prefix: "ENG-10483", title: longUrl, values: { status: "review", priority: "low", assignee: "aleksandra", labels: ["bug"], estimate: 0, due: "2024-01-01", customer: ["halcyon"], impact: 1 } },
	{ id: "w4", prefix: "ENG-10484", title: "顧客の請求書でPDFの会社名が切れる問題 🧾", values: { status: "todo", priority: "medium", assignee: "fox", labels: ["design"], estimate: 1, due: "2026-12-01", customer: [], impact: 2 } },
	{ id: "w5", prefix: "ENG-10485", title: germanLabel, values: { status: "done", priority: "high", assignee: "ngoc-han", labels: ["feature"], estimate: 1000000, due: null, customer: ["bluebird"], impact: 3 } },
]

export const worstComments: ReadonlyArray<CommentThread> = [
	{
		id: "wt1",
		comments: [
			{ id: "wc1", actor: christopher, body: `Same as ${longUrl}`, at: "2026-12-01T09:12:00Z", reactions: [{ emoji: "👀", count: 1284, mine: false, names: ["Jo"] }] },
			{ id: "wc2", actor: jo, body: "+1", at: "2026-11-01T09:40:00Z", mine: true },
			{ id: "wc3", actor: fox, body: germanLabel, at: "2023-06-01T09:44:00Z", edited: true },
		],
	},
]

export const worstActivity: ReadonlyArray<ActivityEntry> = [
	{ id: "wa1", actor: aleksandra, action: "changed the status", from: { label: "In Progress" }, to: { label: "Waiting for the customer's legal team" }, at: "2026-12-01T11:59:40Z" },
	{ id: "wa2", actor: bot, onBehalfOf: christopher, via: "Customer escalations routine", action: "attached", to: { label: longFile }, at: "2026-11-20T08:00:00Z" },
	{ id: "wa3", actor: j, action: "renamed the issue", to: { label: longTitle }, at: "2023-03-04T08:00:00Z" },
]

export const worstRuns: ReadonlyArray<RunSummary> = [
	{ id: "wr1", title: longTitle, status: "failed", reason: `Couldn't reach ${longUrl}`, trigger: "Webhook from the billing system", onBehalfOf: christopher, startedAt: "2026-12-01T11:00:00Z", durationMs: 4_620_000, cost: { value: 1284, unit: "tasks" }, replayCount: 1, can: ["replay", "delete"] },
	{ id: "wr2", title: "x", status: "succeeded", startedAt: "2023-01-01T00:00:00Z", can: [] },
	{ id: "wr3", title: germanLabel, status: "running", trigger: "Schedule", startedAt: "2026-12-01T11:59:00Z", durationMs: 0, can: ["stop"] },
]

export const worstChannel: ReadonlyArray<ChannelMessage> = [
	{
		id: "wch1",
		actor: christopher,
		at: "2026-11-30T17:52:00Z",
		body: `Heads up: forward escalations to ${longEmail}`,
		replies: { count: 1, participants: [jo], lastAt: "2026-11-30T18:00:00Z" },
		reactions: [{ emoji: "👀", count: 1284, mine: false, names: [aleksandra.name] }],
	},
	{ id: "wch2", actor: bot, onBehalfOf: aleksandra, at: "2026-12-01T09:43:00Z", body: "Found 1,284 invoices with the name cut off." },
	{ id: "wch3", actor: fox, at: "2026-12-01T09:46:00Z", body: germanLabel },
]

export const worstResults: ReadonlyArray<SearchResult> = [
	{ id: "s1", title: longTitle, snippet: `…forward it to ${longEmail} before…`, path: `Northwind Industries Holdings › ${germanLabel}`, source: "Pages", meta: "Edited 3 years ago" },
	{ id: "s2", title: longUrl, source: "Messages" },
	{ id: "s3", title: "x" },
]
