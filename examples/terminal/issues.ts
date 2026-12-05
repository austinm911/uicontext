import type { Actor } from "../../src/domain/Actor.ts"
import type { CommandItem } from "../../src/kit/CommandMenu.core.ts"
import type { InboxItem } from "../../src/kit/Inbox.core.ts"

// The demo's data: a team's issues, the people on it, and the commands the palette offers.

/** The demo runs at a fixed time, so every run (and every recording) reads the same. */
export const NOW = "2026-12-04T10:00:00Z"

export const me: Actor = { id: "you", name: "You", kind: "person" }
export const scout: Actor = { id: "scout", name: "Scout", kind: "agent" }
export const people: ReadonlyArray<Actor> = [
	{ id: "ada", name: "Ada Lovelace", kind: "person" },
	{ id: "ben", name: "Ben Okafor", kind: "person" },
	scout,
]

export const STATUSES = { todo: "Todo", progress: "In progress", review: "In review", done: "Done" } as const
export type Status = keyof typeof STATUSES

export interface Issue {
	readonly id: string
	readonly key: string
	readonly title: string
	readonly description: string
	readonly status: Status
	readonly assignee: string | null
	readonly minutesAgo: number
	readonly read: boolean
	readonly needsYou?: boolean | undefined
}

export const issues: ReadonlyArray<Issue> = [
	{ id: "eng-12", description: "After a password reset, the next sign-in says the link expired. Clearing cookies fixes it, so the old session outlives the reset.", key: "ENG-12", title: "Sign-in fails after a password reset", status: "progress", assignee: "ada", minutesAgo: 4, read: false, needsYou: true },
	{ id: "eng-15", description: "Exports of more than 500 rows lose the final row. Smaller exports are complete.", key: "ENG-15", title: "Export to CSV drops the last row", status: "todo", assignee: null, minutesAgo: 22, read: false },
	{ id: "eng-9", description: "Searching for resume doesn't find résumé. Scout has a fix up that folds accents before matching.", key: "ENG-9", title: "Search ignores accented letters", status: "review", assignee: "scout", minutesAgo: 75, read: true },
	{ id: "eng-21", description: "Customers in Canada see prices in US dollars on the billing page, though their invoices are right.", key: "ENG-21", title: "Billing page shows the wrong currency in Canada", status: "todo", assignee: "ben", minutesAgo: 130, read: false },
	{ id: "eng-7", description: "With dark mode on, a full reload shows a white page for a moment before the theme applies.", key: "ENG-7", title: "Dark mode flashes white on load", status: "progress", assignee: "ada", minutesAgo: 300, read: true },
	{ id: "eng-30", description: "Invites to a few company domains are flagged as spam. The sending domain may be missing a record.", key: "ENG-30", title: "Invite email lands in spam for some domains", status: "todo", assignee: null, minutesAgo: 1440, read: true },
	{ id: "eng-4", description: "Uploads on throttled connections sat at 99% until the request timed out. Fixed by streaming the last chunk.", key: "ENG-4", title: "Upload stalls at 99% on slow connections", status: "done", assignee: "ben", minutesAgo: 2880, read: true },
]

const nameOf = (id: string | null) => (id === null ? "Unassigned" : (people.find((p) => p.id === id)?.name ?? id))

const minutesBefore = (iso: string, minutes: number) => new Date(Date.parse(iso) - minutes * 60_000).toISOString()

/** An issue as the list shows it, with its status, owner and description for the details under it. */
export const toItem = (issue: Issue): InboxItem => ({
	id: issue.id,
	prefix: issue.key,
	title: issue.title,
	summary: `${STATUSES[issue.status]} · ${nameOf(issue.assignee)}`,
	detail: issue.description,
	href: `/issues/${issue.key}`,
	at: minutesBefore(NOW, issue.minutesAgo),
	read: issue.read,
	...(issue.needsYou === true ? { needsYou: true } : {}),
	...(issue.status === "done" ? { closed: "Done" } : {}),
})

export const snoozeChoices = [
	{ label: "Later today", until: "2026-12-04T15:00:00Z" },
	{ label: "Tomorrow", until: "2026-12-05T09:00:00Z" },
	{ label: "Next week", until: "2026-12-07T09:00:00Z" },
]

/** What the palette offers, for the open issue (or with issue commands disabled when none is). */
export const commandsFor = (open: Issue | null): ReadonlyArray<CommandItem> => {
	const none = open === null ? { disabled: "Open an issue first" } : {}
	return [
		{ id: "status", label: "Change status…", group: "Issue", keywords: ["state", "move"], ...none },
		...Object.entries(STATUSES).map(([id, label]) => ({
			id: `status:${id}`,
			label,
			parent: "status",
			...(open?.status === id ? { hint: "current" } : {}),
		})),
		{ id: "assign", label: "Assign to…", group: "Issue", keywords: ["owner"], ...none },
		...people.map((p) => ({ id: `assign:${p.id}`, label: p.name, parent: "assign", ...(open?.assignee === p.id ? { hint: "current" } : {}) })),
		{ id: "read", label: open?.read === false ? "Mark as read" : "Mark as unread", group: "Issue", shortcut: ["U"], ...none },
		{ id: "ask", label: "Ask Scout about this issue", group: "Issue", keywords: ["agent", "chat"], ...none },
		{ id: "go-issues", label: "Go to issues", group: "Navigation", shortcut: ["Tab"] },
		{ id: "go-chat", label: "Go to chat", group: "Navigation", shortcut: ["Tab"] },
		{ id: "clear-chat", label: "Clear the conversation", group: "Chat" },
		{ id: "quit", label: "Quit", group: "App", shortcut: ["Ctrl", "C"] },
	]
}

/** Scout's answer, worked out from the issue rather than made up on the spot. */
export const answerFor = (issue: Issue | null) => {
	if (issue === null) return "Open an issue with Enter and I'll look at it with you."
	const state = `${issue.key} (${STATUSES[issue.status]})`
	if (issue.status === "done") return `${state} is closed. If it came back, reopen it and I'll compare it with the last fix.`
	if (issue.assignee === null) return `${state} has no owner. Assign it and I'll draft the first steps.`
	return `${state} is with ${nameOf(issue.assignee)}. Nothing blocks it that I can see. I can draft a plan, or a reply to whoever reported it.`
}
