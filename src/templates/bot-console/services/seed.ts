import type { Bot, ChatEntry, MemoryEntry, Permissions, ReplyStep, Routine, Screen, Session, Skill } from "../domain/Bot.ts"
import { fresh } from "../../shared/clock.ts"

// The sample workspace the in-memory service starts from: three bots, a conversation with the
// primary one, and each bot's skills, routines and memory. It also scripts how a bot answers, so a
// message sent in the preview runs steps, moves the computer and streams a reply. Delete this file
// once your backend runs real bots.

export const seedBots: ReadonlyArray<Bot> = [
	{
		id: "scout", name: "Scout", role: "Researches companies, markets and people, and writes briefs.", model: "deep", primary: true, tint: "#6366f1",
		instructions: "Research with primary sources. Cite every claim. Write briefs as three short sections: what happened, why it matters, what to do.",
	},
	{
		id: "ledger", name: "Ledger", role: "Reconciles invoices, chases late payments and prepares the month-end close.", model: "balanced", primary: false, tint: "#10b981",
		instructions: "Match each invoice to a purchase order before paying. Never pay more than $5,000 without asking.",
	},
	{
		id: "relay", name: "Relay", role: "Triages the support inbox and drafts replies for review.", model: "fast", primary: false, tint: "#f59e0b",
		instructions: "Answer in the customer's language. Tag every ticket with a product area. Escalate refunds to a person.",
	},
]

export const seedPermissions: Readonly<Record<string, Permissions>> = {
	scout: { browse: true, code: true, email: false, purchases: false },
	ledger: { browse: true, code: false, email: true, purchases: false },
	relay: { browse: false, code: false, email: true, purchases: false },
}

const idleScreen = (title: string, lines: ReadonlyArray<string>, url: string): Screen => ({
	state: "idle", control: "agent", url, page: { title, lines },
})

const done = (id: string, title: string, duration: string, input?: string, result?: string): ReplyStep => ({
	id, title, status: "succeeded", duration, ...(input === undefined ? {} : { input }), ...(result === undefined ? {} : { result }),
})

export const seedSessions: Readonly<Record<string, Session>> = {
	scout: {
		bot: "scout",
		running: false,
		screen: idleScreen("Northwind Q3 results", [
			"Revenue grew 18% year over year to $412M.",
			"Operating margin widened to 21%, up from 17%.",
			"Guidance for Q4 raised to $430M–$440M.",
			"Cloud segment now 44% of revenue.",
			"Headcount flat at 2,140.",
		], "https://investors.northwind.example/q3"),
		entries: [
			{ _tag: "Person", id: "m1", text: "Pull together a brief on Northwind's Q3 results before my 2pm call.", at: fresh("2026-11-30T13:12:00.000Z") },
			{
				_tag: "Reply", id: "m2", at: fresh("2026-11-30T13:13:10.000Z"), status: "succeeded", thought: 6,
				steps: [
					done("s1", "Searched the web", "1.4s", `{ "query": "Northwind Q3 2026 results" }`, "8 results; 3 primary sources"),
					done("s2", "Opened investors.northwind.example", "2.1s", `{ "url": "https://investors.northwind.example/q3" }`),
					done("s3", "Read the earnings release", "3.8s", undefined, "Revenue $412M (+18%), margin 21%, Q4 guide $430–440M"),
					done("s4", "Wrote the brief", "0.9s"),
				],
				text: "**What happened.** Northwind grew revenue 18% to $412M, and operating margin widened to 21%.\n\n**Why it matters.** Cloud is now 44% of revenue, so the margin gain should hold.\n\n**What to do.** Ask on the call whether the raised Q4 guide ($430–440M) assumes the new pricing.",
			},
		],
	},
	ledger: {
		bot: "ledger", running: false, entries: [],
		screen: idleScreen("Invoices due this week", ["INV-2041 Acme Supply — $1,240 — due Dec 2", "INV-2044 Brightline — $8,900 — due Dec 3", "INV-2047 Kestrel Labs — $460 — due Dec 4"], "https://books.example/payables"),
	},
	relay: {
		bot: "relay", running: false, entries: [],
		screen: { state: "asleep", control: "agent", url: "https://support.example/inbox", page: { title: "Support inbox", lines: ["14 open · 3 waiting on a person"] } },
	},
}

const skill = (id: string, name: string, description: string, body: string, extra: Partial<Skill> = {}): Skill =>
	({ id, name, description, body, enabled: true, origin: "Written by Ada", version: "v1", ...extra })

export const seedSkills: Readonly<Record<string, ReadonlyArray<Skill>>> = {
	scout: [
		skill("brief", "Company brief", "A three-part brief on a company from its latest filings.", "1. Find the latest results from the company's own site.\n2. Pull revenue, margin and guidance.\n3. Write what happened, why it matters, what to do.", { isDefault: true, usage: "Used in 9 runs this week" }),
		skill("compare", "Compare competitors", "A table of two to five companies on the numbers that matter.", "Pick the metrics the person names, or revenue, growth and margin.", { usage: "Used in 2 runs this week" }),
		skill("people", "Meeting prep", "Who you're meeting, what they care about, and three questions to ask.", "Read their public profile and recent posts. Keep it to one screen.", { enabled: false }),
		skill("digest", "Weekly market digest", "Scout drafted this from last week's requests.", "Every Monday, summarize the five biggest moves in the companies Ada follows.", { draft: true, origin: "Drafted by Scout" }),
	],
	ledger: [
		skill("match", "Match invoices", "Match each invoice to its purchase order and receipt.", "Flag any amount that differs by more than 2%.", { isDefault: true, usage: "Used in 31 runs this week" }),
		skill("chase", "Chase late payments", "A polite reminder, then a firmer one a week later.", "Never send more than two reminders without asking."),
	],
	relay: [
		skill("triage", "Triage a ticket", "Tag, prioritize and route a new ticket.", "Use the product areas list. Refunds go to a person.", { isDefault: true }),
	],
}

const result = (id: string, at: string, status: "succeeded" | "failed" | "skipped", reason?: string) =>
	({ id, at, status, ...(reason === undefined ? {} : { reason }) })

export const seedRoutines: Readonly<Record<string, ReadonlyArray<Routine>>> = {
	scout: [
		{ id: "morning", title: "Morning market brief", trigger: { kind: "schedule", text: "Every weekday at 8am", parsed: "Mon–Fri 08:00" }, state: "active",
			nextRun: fresh("2026-12-01T13:00:00.000Z"), lastResults: [result("r1", fresh("2026-11-30T13:00:00.000Z"), "succeeded"), result("r2", fresh("2026-11-27T13:00:00.000Z"), "succeeded"), result("r3", fresh("2026-11-26T13:00:00.000Z"), "failed", "The news site timed out")] },
		{ id: "filings", title: "Watch new filings", trigger: { kind: "event", text: "When a followed company files with the regulator" }, state: "active",
			nextRun: null, lastResults: [result("r4", fresh("2026-11-29T21:14:00.000Z"), "succeeded")] },
		{ id: "friday", title: "Friday competitor digest", trigger: { kind: "schedule", text: "Every Friday at 4pm", parsed: "Fri 16:00" }, state: "proposed",
			nextRun: fresh("2026-12-04T21:00:00.000Z"), lastResults: [] },
	],
	ledger: [
		{ id: "close", title: "Month-end close checklist", trigger: { kind: "schedule", text: "On the last weekday of the month at 9am", parsed: "Last Mon–Fri 09:00" }, state: "active",
			nextRun: fresh("2026-12-31T14:00:00.000Z"), lastResults: [result("r5", fresh("2026-10-30T14:00:00.000Z"), "succeeded")] },
		{ id: "reminders", title: "Payment reminders", trigger: { kind: "schedule", text: "Every Tuesday at 10am", parsed: "Tue 10:00" }, state: "paused",
			nextRun: null, lastResults: [result("r6", fresh("2026-11-24T15:00:00.000Z"), "skipped", "Paused by Ada")] },
	],
	relay: [],
}

const memory = (id: string, text: string, savedAt: string, source: string, extra: Partial<MemoryEntry> = {}): MemoryEntry =>
	({ id, text, state: "remembered", savedAt, source: { label: source }, author: "Taught by Ada", ...extra })

export const seedMemory: Readonly<Record<string, ReadonlyArray<MemoryEntry>>> = {
	scout: [
		memory("k1", "Ada follows Northwind, Kestrel Labs and Brightline.", fresh("2026-11-28T15:02:00.000Z"), "Chat: Follow list", { group: "About Ada" }),
		memory("k2", "Briefs are three sections: what happened, why it matters, what to do.", fresh("2026-11-20T10:30:00.000Z"), "Settings", { group: "How to write" }),
		memory("k3", "Cite primary sources over news coverage.", fresh("2026-11-20T10:31:00.000Z"), "Settings", { group: "How to write" }),
		memory("k4", "Ada's calls with investors are on Tuesdays at 2pm.", fresh("2026-11-30T13:14:00.000Z"), "Chat: Northwind brief", { state: "proposed", author: "Noticed by Scout", group: "About Ada" }),
	],
	ledger: [
		memory("k5", "Payments over $5,000 need Ada's approval.", fresh("2026-11-02T09:00:00.000Z"), "Settings", { group: "Rules" }),
	],
	relay: [],
}

/** How a bot answers a message: the steps it runs, the pages it opens, and what it writes. */
export interface Script {
	readonly thought: number
	readonly steps: ReadonlyArray<{ readonly step: ReplyStep; readonly screen?: Screen["page"]; readonly url?: string; readonly activity: string }>
	readonly reply: string
}

export const scriptFor = (bot: Bot, text: string): Script => {
	const topic = text.trim().replace(/[.?!]+$/u, "") || "your request"
	const short = topic.length > 48 ? `${topic.slice(0, 47)}…` : topic
	if (bot.id === "ledger") return {
		thought: 3,
		steps: [
			{ step: { id: "open", title: "Opened payables", status: "succeeded", input: JSON.stringify({ url: "https://books.example/payables" }) },
				url: "https://books.example/payables", activity: `${bot.name} is reading payables`,
				screen: { title: "Invoices due this week", lines: ["INV-2041 Acme Supply — $1,240 — due Dec 2", "INV-2044 Brightline — $8,900 — due Dec 3", "INV-2047 Kestrel Labs — $460 — due Dec 4"], highlight: 1 } },
			{ step: { id: "match", title: "Matched invoices to purchase orders", status: "succeeded", result: "3 of 3 matched; 1 over the approval limit" },
				url: "https://books.example/purchase-orders", activity: `${bot.name} is matching purchase orders`,
				screen: { title: "Purchase orders", lines: ["PO-881 Acme Supply — $1,240 — received", "PO-886 Brightline — $8,900 — received", "PO-890 Kestrel Labs — $460 — received"], highlight: 1 } },
			{ step: { id: "write", title: "Wrote the summary", status: "succeeded" }, activity: `${bot.name} is writing` },
		],
		reply: "Three invoices are due this week, **$10,600** in all.\n\n- **Acme Supply**, $1,240, due Dec 2\n- **Brightline**, $8,900, due Dec 3 — over the $5,000 limit, so it needs your approval\n- **Kestrel Labs**, $460, due Dec 4\n\nAll three match their purchase orders. Shall I schedule the two under the limit?",
	}
	if (bot.id === "relay") return {
		thought: 2,
		steps: [
			{ step: { id: "inbox", title: "Read the support inbox", status: "succeeded", result: "14 open tickets" },
				url: "https://support.example/inbox", activity: `${bot.name} is reading the inbox`,
				screen: { title: "Support inbox", lines: ["#4812 Can't export to CSV — 2 h", "#4809 Refund for a double charge — 5 h", "#4807 SSO login loops — 1 d", "#4801 Feature: dark mode for reports — 2 d"], highlight: 1 } },
			{ step: { id: "tag", title: "Tagged and prioritized 14 tickets", status: "succeeded", result: "Billing 4 · Exports 3 · Login 2 · Other 5" }, activity: `${bot.name} is tagging tickets` },
		],
		reply: "There are **14 open tickets**. The ones to look at first:\n\n- **#4809** a refund for a double charge — refunds go to a person, so it's waiting for you\n- **#4807** SSO login loops for one customer, open a day\n- **#4812** CSV export fails; I drafted a reply with the workaround\n\nThe rest are tagged and routed.",
	}
	return {
		thought: 4,
		steps: [
			{ step: { id: "plan", title: "Planned the work", status: "succeeded", result: "Search, read two sources, write the answer" }, activity: `${bot.name} is planning` },
			{ step: { id: "search", title: "Searched the web", status: "succeeded", input: JSON.stringify({ query: short }), result: "6 results; 2 primary sources" },
				url: "https://search.example/?q=" + encodeURIComponent(short), activity: `${bot.name} is searching for “${short}”`,
				screen: { title: `Results for “${short}”`, lines: ["Official site — the primary source", "Annual report, page 14", "Industry newsletter — weekly roundup", "Forum thread — 41 replies", "Regulator filing, 2026"], highlight: 0 } },
			{ step: { id: "read", title: "Read the official site", status: "succeeded", input: JSON.stringify({ url: "https://example.com/about" }), result: "3 facts noted" },
				url: "https://example.com/about", activity: `${bot.name} is reading the official site`,
				screen: { title: "About us", lines: ["Founded in 2011 and based in Austin.", "Serves 4,000 customers in 30 countries.", "Launched a self-serve plan in October.", "Raised prices 8% for new accounts.", "Opened a support office in Dublin."], highlight: 2 } },
			{ step: { id: "write", title: "Wrote the answer", status: "succeeded" }, activity: `${bot.name} is writing` },
		],
		reply: `Here's what I found on **${short}**.\n\n- The official site says the self-serve plan launched in October.\n- Prices rose 8% for new accounts, which explains the change you saw.\n- They now serve 4,000 customers in 30 countries.\n\nWant me to save this as a brief, or watch for changes?`,
	}
}
