import type { ActivityEntry } from "../../../../src/kit/Activity.ts"
import type { ChannelMessage } from "../../../../src/kit/Channel.ts"
import type { CommentThread } from "../../../../src/kit/Comments.ts"
import type { InboxItem } from "../../../../src/kit/Inbox.ts"
import type { Member } from "../../../../src/kit/Members.ts"
import type { TreePage } from "../../../../src/kit/PageTree.ts"
import type { Item } from "../../../../src/kit/Property.ts"
import type { RunSummary } from "../../../../src/kit/Runs.ts"
import type { SearchResult } from "../../../../src/kit/Search.ts"
import type { ConversationMessage } from "../../../../src/kit/Conversation.ts"
import type { Actor } from "../../../../src/domain/Actor.ts"

// The worst realistic data: the longest names and emails people really have, one-letter names,
// emoji and non-Latin names, missing optional fields, and counts of 0, 1 and 1,284. The browser
// tests render the record, people and conversation components with it at their real width, at
// 320px and at 200% zoom, and the Worst case switch on their demos shows it.

const person = (id: string, name: string): Actor => ({ id, name, kind: "person" })

export const aleksandra = person("aleksandra", "Aleksandra Wiśniewska-Kowalczyk")
export const christopher = person("christopher", "Christopher Alexander Montgomery III")
export const jo = person("jo", "Jo")
export const j = person("j", "J")
export const fox = person("fox", "🦊 Fox")
export const xiuying = person("xiuying", "王秀英")
export const ngocHan = person("ngoc-han", "Đặng Thị Ngọc Hân")
export const konstantin = person("konstantin", "Konstantin Oberhauser-Wettstein")
export const bot: Actor = { id: "relay", name: "Relay Customer Escalations Assistant", kind: "agent" }

export const worstActors: ReadonlyArray<Actor> = [aleksandra, christopher, jo, j, fox, xiuying, ngocHan, konstantin, bot]

export const longEmail = "bartholomew.fitzgerald@northwind-industries-holdings.example.com"
export const longUrl = "https://example.com/workspaces/acme/projects/q3-launch/docs/9f8e7d6c5b4a?tab=comments&filter=unresolved"
export const longFile = "Q3 Board Deck — FINAL (revised) v12 [approved by legal].pdf"
export const cameraFile = "IMG_20250914_183022_HDR_portrait_edited_edited.HEIC"
export const longTitle =
	"Invoice PDF cuts off long company names when the customer's legal entity includes a parenthetical registration number"
export const germanLabel = "Benachrichtigungseinstellungen"

/** "Today" for the worst case, so relative times read the same on every run. */
export const worstNow = "2026-12-01T12:00:00Z"

/** People as a `person` property's options. */
export const worstPeople = worstActors.map((a) => ({
	value: a.id,
	label: a.name,
	glyph: { _tag: "Person" as const, id: a.id, name: a.name, agent: a.kind === "agent" },
}))

/** Issues for the record views, with the issue fields from issues.ts; status, labels and estimates stretched. */
export const worstIssues: ReadonlyArray<Item> = [
	{ id: "w1", prefix: "ENG-10482", title: longTitle, values: { status: "doing", priority: "urgent", assignee: "christopher", labels: ["bug", "feature", "design"], estimate: 1284, due: "2026-12-04", customer: ["northwind"], impact: 3 } },
	{ id: "w2", prefix: "ENG-7", title: "x", values: { status: "todo", priority: null, assignee: "j", labels: [], estimate: null, due: null, customer: [], impact: null } },
	{ id: "w3", prefix: "ENG-10483", title: longUrl, values: { status: "review", priority: "low", assignee: "aleksandra", labels: ["bug"], estimate: 0, due: "2024-01-01", customer: ["halcyon"], impact: 1 } },
	{ id: "w4", prefix: "ENG-10484", title: "顧客の請求書でPDFの会社名が切れる問題 🧾", values: { status: "todo", priority: "medium", assignee: "fox", labels: ["design"], estimate: 1, due: "2026-12-01", customer: [], impact: 2 } },
	{ id: "w5", prefix: "ENG-10485", title: germanLabel, values: { status: "done", priority: "high", assignee: "ngoc-han", labels: ["feature"], estimate: 1000000, due: null, customer: ["bluebird"], impact: 3 } },
]

export const worstMessages: ReadonlyArray<ConversationMessage> = [
	{ id: "w1", actor: christopher, at: "2026-12-01T09:41:00Z", body: `Can you check ${longUrl} before the call? Forward anything odd to ${longEmail}.` },
	{
		id: "w2",
		actor: bot,
		onBehalfOf: aleksandra,
		at: "2026-12-01T09:42:00Z",
		body: "Found 1,284 invoices with the name cut off. Here's the list.",
		attachments: [
			{ id: "a1", name: longFile, size: 48_213_504, type: "application/pdf" },
			{ id: "a2", name: cameraFile, size: 3_204_112, type: "image/heic" },
		],
	},
	{ id: "w3", actor: j, at: "2026-12-01T09:43:00Z", body: "ok" },
	{ id: "w4", actor: xiuying, at: "2026-12-01T09:44:00Z", body: "我来看看发票模板。" },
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

export const worstMembers: ReadonlyArray<Member> = [
	{ ...aleksandra, email: longEmail, role: "admin" },
	{ ...christopher, email: "first.last+billing-notifications@example.com", role: "member" },
	{ ...j, email: "a@b.test", role: "member" },
	{ ...fox, role: "member" },
	{ ...xiuying, email: "wang.xiuying@example.com", role: "member" },
	{ id: "relay", name: bot.name, kind: "agent", role: "member" },
]

export const worstRuns: ReadonlyArray<RunSummary> = [
	{ id: "wr1", title: longTitle, status: "failed", reason: `Couldn't reach ${longUrl}`, trigger: "Webhook from the billing system", onBehalfOf: christopher, startedAt: "2026-12-01T11:00:00Z", durationMs: 4_620_000, cost: { value: 1284, unit: "tasks" }, replayCount: 1, can: ["replay", "delete"] },
	{ id: "wr2", title: "x", status: "succeeded", startedAt: "2023-01-01T00:00:00Z", can: [] },
	{ id: "wr3", title: germanLabel, status: "running", trigger: "Schedule", startedAt: "2026-12-01T11:59:00Z", durationMs: 0, can: ["stop"] },
]

export const worstInbox: ReadonlyArray<InboxItem> = [
	{ id: "wi1", prefix: "ENG-10482", title: longTitle, summary: `${christopher.name} mentioned you: forward it to ${longEmail}`, actor: christopher, href: "/issues/w1", at: "2026-12-01T11:00:00Z", read: false, needsYou: true, actions: [{ id: "approve", label: "Approve refund", tone: "accent" }, { id: "decline", label: "Decline", tone: "danger" }] },
	{ id: "wi2", title: "x", summary: "", href: "/issues/w2", at: "2023-01-01T00:00:00Z", read: true },
	{ id: "wi3", title: germanLabel, summary: "我来看看发票模板。", actor: fox, href: "/issues/w3", at: "2026-11-30T11:00:00Z", read: false },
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

export const worstPages: ReadonlyArray<TreePage> = [
	{ id: "p1", title: longTitle, icon: "🧾" },
	{ id: "p2", title: germanLabel, parent: "p1" },
	{ id: "p3", title: "x" },
	{ id: "p4", title: "王秀英的会议记录" },
]

export const worstResults: ReadonlyArray<SearchResult> = [
	{ id: "s1", title: longTitle, snippet: `…forward it to ${longEmail} before…`, path: `Northwind Industries Holdings › ${germanLabel}`, source: "Pages", meta: "Edited 3 years ago" },
	{ id: "s2", title: longUrl, source: "Messages" },
	{ id: "s3", title: "x" },
]
