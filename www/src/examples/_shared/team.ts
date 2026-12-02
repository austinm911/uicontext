import type { Actor } from "../../../../src/domain/Actor.ts"
import type { ChannelMessage } from "../../../../src/kit/Channel.ts"

// One morning in #triage: Ada asks Scout to triage the overnight bugs, Scout thinks, searches,
// asks before moving three issues to Payments, and reports back in the thread.

export const ada: Actor = { id: "ada", name: "Ada Lovelace", kind: "person" }
export const ben: Actor = { id: "ben", name: "Ben Okafor", kind: "person" }
export const mira: Actor = { id: "mira", name: "Mira Patel", kind: "person" }
export const scout: Actor = { id: "scout", name: "Scout", kind: "agent" }
export const members: ReadonlyArray<Actor> = [scout, ben, mira, ada]

/** "Today" in these examples, so the day separators read the same for every visitor. */
export const now = "2026-12-01T12:00:00Z"

export const channel: ReadonlyArray<ChannelMessage> = [
	{ id: "c1", actor: ben, at: "2026-11-30T17:52:00Z", body: "Heads up: checkout errors are up since the 5 PM deploy. Looking into it." },
	{
		id: "c2", actor: ada, at: "2026-12-01T09:41:00Z",
		body: "@Scout can you triage the bugs that came in overnight? Anything that touches checkout goes to Payments.",
		replies: { count: 3, participants: [scout, ben, ada], lastAt: "2026-12-01T09:58:00Z" },
		reactions: [{ emoji: "👀", count: 2, mine: false, names: ["Ben Okafor", "Mira Patel"] }],
	},
	{
		id: "c3", actor: scout, onBehalfOf: ada, at: "2026-12-01T09:43:00Z",
		status: { status: "succeeded", label: "Triaged 14 issues", detail: "9 duplicates closed" },
		reasoning: { seconds: 11, text: "Search issues opened after 18:00. Match titles and stack traces against open issues. Checkout bugs: payments, cart and invoice components." },
		body: "Three new bugs touch checkout:\n\n- **PAY-412** Card declined when retrying payment\n- **PAY-415** VAT shown twice on EU invoices\n- **PAY-418** Wallet button missing on tablets\n\nI'd like to move them to Payments.",
		reactions: [{ emoji: "🎉", count: 3, mine: true, names: ["Ada Lovelace", "Ben Okafor", "Mira Patel"] }],
	},
	{ id: "c4", actor: scout, onBehalfOf: ada, at: "2026-12-01T09:43:00Z", body: "" },
	{
		id: "c5", actor: scout, at: "2026-12-01T09:44:00Z", ephemeral: true,
		body: "Two issues assigned to you were closed as duplicates: **ENG-88** and **ENG-91**. Their reporters were added to the originals.",
	},
	{ id: "c6", actor: mira, at: "2026-12-01T09:46:00Z", body: "Thanks! I'll take PAY-415, VAT is mine." },
	{ id: "c7", actor: mira, at: "2026-12-01T09:47:00Z", body: "The invoice template changed on Tuesday, I bet that's it." },
]

/** The thread under Ada's request. */
export const thread: ReadonlyArray<ChannelMessage> = [
	channel[1]!,
	{
		id: "t1", actor: scout, onBehalfOf: ada, at: "2026-12-01T09:42:00Z",
		status: { status: "succeeded", label: "Searched issues opened since 6 PM", detail: "14 found" },
		body: "On it. 14 issues came in overnight; I'm checking them against open reports.",
	},
	{ id: "t2", actor: ben, at: "2026-12-01T09:55:00Z", body: "PAY-412 is from the 5 PM deploy. I'm rolling it back now." },
	{ id: "t3", actor: ada, at: "2026-12-01T09:58:00Z", body: "Thanks Ben 🙏" },
]

/** The approval Scout asks for in the channel (message c4). */
export const moveApproval = {
	id: "move-payments",
	title: "Move 3 issues to Payments",
	tool: "issues.update",
	fields: [
		{ label: "Issues", value: "PAY-412, PAY-415, PAY-418" },
		{ label: "Team", value: "Triage → Payments" },
		{ label: "Priority", value: "PAY-412 → Urgent, others → High" },
	],
	digest: "issues.update:PAY-412,415,418:7f3a",
	choices: [
		{ id: "deny", label: "Deny", answered: "Denied", dismiss: true },
		{ id: "approve", label: "Approve", answered: "Approved", primary: true },
	],
}
