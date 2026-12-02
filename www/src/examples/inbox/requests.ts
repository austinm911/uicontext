import type { Actor } from "../../../../src/domain/Actor.ts"
import type { InboxItem, SnoozeChoice } from "../../../../src/kit/Inbox.ts"

// Monday morning for Ada: two agents wait on her, people mention her, and one approval closed
// while she was away.

export const ada: Actor = { id: "ada", name: "Ada Lovelace", kind: "person" }
const ben: Actor = { id: "ben", name: "Ben Okafor", kind: "person" }
const mira: Actor = { id: "mira", name: "Mira Patel", kind: "person" }
const scout: Actor = { id: "scout", name: "Scout", kind: "agent" }
const ledger: Actor = { id: "ledger", name: "Ledger", kind: "agent" }
const nightly: Actor = { id: "nightly", name: "Nightly digest", kind: "routine" }

/** "Now" in these examples, so relative times read the same for every visitor. */
export const now = "2026-12-01T12:00:00Z"

export const snoozeChoices: ReadonlyArray<SnoozeChoice> = [
	{ label: "Later today", until: "2026-12-01T17:00:00Z" },
	{ label: "Tomorrow", until: "2026-12-02T09:00:00Z" },
	{ label: "Next week", until: "2026-12-07T09:00:00Z" },
]

export const requests: ReadonlyArray<InboxItem> = [
	{
		id: "r1",
		prefix: "PAY-412",
		title: "Card declined when retrying payment",
		summary: "Scout wants to merge its fix: 3 files, tests pass",
		actor: scout,
		href: "#PAY-412",
		at: "2026-12-01T11:48:00Z",
		read: false,
		needsYou: true,
		actions: [
			{ id: "merge", label: "Merge", tone: "accent" },
			{ id: "review", label: "Review first", consequential: false },
		],
	},
	{
		id: "r2",
		title: "Refund $1,240.00 to Northwind Freight",
		summary: "Ledger needs approval: over the $500 limit",
		actor: ledger,
		href: "#refund-88",
		at: "2026-12-01T11:20:00Z",
		read: false,
		needsYou: true,
		actions: [
			{ id: "approve", label: "Approve", tone: "accent" },
			{ id: "deny", label: "Deny", tone: "danger" },
		],
	},
	{
		id: "r3",
		prefix: "PAY-415",
		title: "VAT shown twice on EU invoices",
		summary: "Mira mentioned you: “the template changed on Tuesday”",
		actor: mira,
		href: "#PAY-415",
		at: "2026-12-01T09:47:00Z",
		read: false,
	},
	{
		id: "r4",
		title: "Which region should the staging database run in?",
		summary: "Scout asked a question in #infra",
		actor: scout,
		href: "#infra-question",
		at: "2026-12-01T08:15:00Z",
		read: true,
		needsYou: true,
		actions: [{ id: "answer", label: "Answer", consequential: false }],
	},
	{
		id: "r5",
		prefix: "ENG-142",
		title: "Sign-in links expire before the email arrives",
		summary: "Ben assigned it to you",
		actor: ben,
		href: "#ENG-142",
		at: "2026-11-30T17:52:00Z",
		read: true,
	},
	{
		id: "r6",
		title: "Rotate the webhook signing secret",
		summary: "Scout asked to rotate it",
		actor: scout,
		href: "#secret-rotation",
		at: "2026-11-30T15:05:00Z",
		read: true,
		needsYou: true,
		closed: "Approved by Ben since",
	},
	{
		id: "r7",
		title: "Weekly usage report",
		summary: "Nightly digest posted the numbers",
		actor: nightly,
		href: "#usage-week-48",
		at: "2026-11-30T06:00:00Z",
		read: false,
		snoozedUntil: "2026-12-02T09:00:00Z",
	},
]
