import type { Persona } from "../../../kit/Persona.ts"
import type { Agent, Entry, MemoryEntry, Routine, Screen, Session, Skill } from "../domain/Agent.ts"

// The sample console the in-memory service starts from: eleven agents with their jobs, a few
// conversations, the routines and memory of the Chief of Staff, and what each agent says when you
// message it. Times are minutes before the moment the service starts, so the sample always reads as
// today. Delete this file once your backend runs real agents.

export interface State {
	readonly agents: ReadonlyArray<Agent>
	readonly sessions: Readonly<Record<string, Session>>
	readonly routines: Readonly<Record<string, ReadonlyArray<Routine>>>
	readonly memory: Readonly<Record<string, ReadonlyArray<MemoryEntry>>>
	readonly skills: Readonly<Record<string, ReadonlyArray<Skill>>>
}

/** What an agent says and shows when it gets a message it has no special script for. */
export interface Job {
	readonly page: Screen["page"]
	readonly url: string
	readonly doing: ReadonlyArray<string>
	readonly answer: string
	readonly status: string
	/** the words that make a message this agent's business */
	readonly topics: RegExp
}

interface Seat {
	readonly id: string
	readonly name: string
	readonly persona: Persona
	readonly status: string
	readonly ago: number
	readonly unread?: boolean
	readonly state?: Agent["state"]
	readonly pinned?: boolean
	readonly work: Job
}

const seats: ReadonlyArray<Seat> = [
	{
		id: "chief", name: "Chief of Staff", persona: { shape: "circle", color: "purple" }, ago: 4, pinned: true,
		status: "Morning check-in done. All on track, no blockers.",
		work: {
			topics: /\b(?:halcyon|pilot|sso|on track|blocker|priorit|team|board|status|latest|update)/iu,
			url: "https://crm.harborpine.example/accounts/halcyon", page: { title: "Halcyon Health · Pilot", lines: ["Stage: Pilot planning", "Open item: SSO before pilot", "Owner: Ada Okafor", "Next call: Thursday, 10:00 AM", "Contract value: $86,000"], highlight: 1 },
			doing: ["Opening the CRM", "Reading Thursday's call notes"],
			answer: "Halcyon's pilot plan is current. The one open item is SSO, which their IT lead owns and expects by Thursday.",
			status: "Halcyon pilot on track. SSO due Thursday.",
		},
	},
	{
		id: "inbox", name: "Inbox", persona: { shape: "drop", color: "blue" }, ago: 15, pinned: true, state: "waiting",
		status: "Inbox at 3. Two need replies.",
		work: {
			topics: /\b(?:inbox|e-?mails?|mail|repl(?:y|ies)|priya|thread)/iu,
			url: "https://mail.harborpine.example/inbox", page: { title: "Inbox · 3", lines: ["Priya Anand · Remittance for invoice 4410", "Marcus Lee · Thursday's pilot call", "Kestrel Foods · Revised PO 44710"], highlight: 0 },
			doing: ["Opening your inbox", "Reading Priya's reply"],
			answer: "Drafted a reply to Priya. Send it?",
			status: "Inbox at 3. A reply to Priya is ready.",
		},
	},
	{
		id: "calendar", name: "Calendar", persona: { shape: "cloud", color: "green" }, ago: 50, pinned: true,
		status: "Moved Thursday's 1:1. Conflict cleared.",
		work: {
			topics: /\b(?:calendar|meeting|1:1|free|busy|availab|thursday|friday|week)/iu,
			url: "https://calendar.harborpine.example/week", page: { title: "This week", lines: ["Mon 10:00 · Pipeline review", "Tue 14:00 · Halcyon prep", "Thu 10:00 · Halcyon pilot call", "Thu 15:30 · 1:1 with Marcus", "Fri 16:00 · Team update"], highlight: 3 },
			doing: ["Checking this week", "Finding a free half hour"],
			answer: "You're free Thursday from 2:00 to 3:30 PM and Friday morning. Want me to hold one?",
			status: "Thursday 2:00 PM is open. Holding nothing yet.",
		},
	},
	{
		id: "recruiting", name: "Recruiting", persona: { shape: "circle", color: "brown" }, ago: 23, unread: true,
		status: "Shortlist of 5 ready for your review.",
		work: {
			topics: /\b(?:candidate|shortlist|hire|hiring|recruit|design lead|interview|portfolio)/iu,
			url: "https://jobs.harborpine.example/design-lead", page: { title: "Design lead · 48 applicants", lines: ["Jo Tanaka · 9 yrs · Portfolio ✓", "Ólafur Darri · 7 yrs · Portfolio ✓", "Seán O'Brien · 11 yrs · Referred", "Mei Lin · 6 yrs · Portfolio ✓", "Amara Okoye · 8 yrs · Portfolio ✓"] },
			doing: ["Opening the applicants", "Comparing portfolios"],
			answer: "Jo and Seán are the strongest. Both can start in January. Want me to book first calls?",
			status: "Jo and Seán lead the shortlist.",
		},
	},
	{
		id: "outreach", name: "Outreach", persona: { shape: "blob", color: "teal" }, ago: 40,
		status: "14 drafts queued for approval.",
		work: {
			topics: /\b(?:outreach|sequence|drafts?|prospect|clinic|opened)/iu,
			url: "https://crm.harborpine.example/sequences", page: { title: "Q1 clinic outreach", lines: ["14 drafts · waiting", "Opened last week: 38%", "Replies: 6", "Meetings booked: 2"], highlight: 0 },
			doing: ["Opening the sequence", "Checking last week's replies"],
			answer: "Six replies last week, two meetings booked. The 14 new drafts follow the same opener.",
			status: "14 drafts queued. 2 meetings booked.",
		},
	},
	{
		id: "support", name: "Support", persona: { shape: "pill", color: "red" }, ago: 60 * 18,
		status: "9 resolved, 1 escalated.",
		work: {
			topics: /\b(?:tickets?|support|escalat|customer|login|bug)/iu,
			url: "https://help.harborpine.example/queue", page: { title: "Support queue", lines: ["#2291 · Login loop on mobile · escalated", "#2290 · Invoice copy · resolved", "#2288 · Export to CSV · resolved"], highlight: 0 },
			doing: ["Opening the queue", "Reading the escalated ticket"],
			answer: "The escalated ticket is a login loop on mobile. Engineering has it; I told the customer to expect a fix Wednesday.",
			status: "1 escalated. Customer updated.",
		},
	},
	{
		id: "receipts", name: "Receipts", persona: { shape: "triangle", color: "pink" }, ago: 60 * 24 * 6,
		status: "13 coded, one missing a total.",
		work: {
			topics: /\b(?:receipts?|expenses?|statements?|card|coded)/iu,
			url: "https://cards.harborpine.example/statements", page: { title: "Business card ••4417", lines: ["Nov 21 · Harbor Café · —", "Nov 20 · Marlow Freight · $1,240.00", "Nov 19 · Office supplies · $86.40"], highlight: 0 },
			doing: ["Opening the card portal"],
			answer: "Matched 13 receipts. One is missing a total: Harbor Café, November 21.",
			status: "13 coded, one missing a total.",
		},
	},
	{
		id: "bills", name: "Vendor Bills", persona: { shape: "square", color: "amber" }, ago: 60 * 26,
		status: "Pulled 7 invoices from vendor portals.",
		work: {
			topics: /\b(?:invoices?|bills?|vendor|supplier|alder|due)/iu,
			url: "https://portal.alder-supply.example/invoices", page: { title: "Alder Supply · Invoices", lines: ["4410 · $1,920.00 · due Friday", "4416 · $1,402.50 · due Friday", "4421 · $860.00 · due Friday"] },
			doing: ["Opening the supplier portal"],
			answer: "Signed in. Three invoices are due Friday, $4,182.50 in all. Pay them?",
			status: "3 invoices ready to pay. $4,182.50.",
		},
	},
	{
		id: "homes", name: "Home Search", persona: { shape: "hexagon", color: "green" }, ago: 60 * 24 * 2,
		status: "2 new listings under budget.",
		work: {
			topics: /\b(?:listings?|house|home|open house|quarry|budget|yard)/iu,
			url: "https://homes.example/search", page: { title: "Saved search · 3 bed", lines: ["14 Alder Lane · $612,000 · new", "9 Quarry Road · $589,000 · new", "201 Harbor St · $640,000"], highlight: 0 },
			doing: ["Checking new listings"],
			answer: "Two new listings under $620,000. 9 Quarry Road has the bigger yard and an open house Saturday.",
			status: "Open house Saturday at 9 Quarry Road.",
		},
	},
	{
		id: "travel", name: "Travel", persona: { shape: "blob", color: "orange" }, ago: 60 * 24 * 3,
		status: "Fares to Lisbon dropped $84.",
		work: {
			topics: /\b(?:flights?|fares?|lisbon|trip|travel|porto|hotel)/iu,
			url: "https://fares.example/lisbon", page: { title: "Boston → Lisbon · Mar 12", lines: ["Nonstop 7:05 PM · $612 (was $696)", "1 stop 9:40 PM · $544", "Nonstop 10:15 PM · $701"], highlight: 0 },
			doing: ["Checking fares"],
			answer: "The 7:05 PM nonstop is $612, down $84. Fares usually rise again in two weeks.",
			status: "Lisbon nonstop at $612.",
		},
	},
	{
		id: "night", name: "Night Shift", persona: { shape: "square", color: "blue" }, ago: 105,
		status: "Digest ready for 7:00 AM.",
		work: {
			topics: /\b(?:digest|overnight|tomorrow|morning)/iu,
			url: "https://notes.harborpine.example/digest", page: { title: "Morning digest", lines: ["3 decisions waiting", "Halcyon pilot call Thursday", "Payroll closes Wednesday"] },
			doing: ["Writing the digest"],
			answer: "Tomorrow's digest will lead with the three decisions waiting on you.",
			status: "Tomorrow's digest is queued.",
		},
	},
]

/** What each agent does when you message it. */
export const work: Readonly<Record<string, Job>> = Object.fromEntries(seats.map((seat) => [seat.id, seat.work]))

const screenOf = (seat: Seat): Screen => ({ state: "idle", control: "agent", url: seat.work.url, page: seat.work.page })

/** The sample state, with every time `ago` minutes before `now` (epoch milliseconds). */
export const seed = (now: number): State => {
	const at = (minutes: number) => new Date(now - minutes * 60_000).toISOString()
	const person = (id: string, minutes: number, text: string, mentions: ReadonlyArray<string> = []): Entry => ({ _tag: "Person", id, text, at: at(minutes), mentions })
	const reply = (id: string, minutes: number, text: string, files: Extract<Entry, { _tag: "Reply" }>["files"] = []): Entry =>
		({ _tag: "Reply", id, text, at: at(minutes), status: "done", files })
	const conversations: Readonly<Record<string, ReadonlyArray<Entry>>> = {
		chief: [
			person("c1", 60 * 15 + 9, "What's the latest on Halcyon Health?"),
			reply("c2", 60 * 15 + 8, "From Tuesday's call notes, they need SSO and a calendar integration before they'll start a pilot."),
			reply("c3", 60 * 15 + 8, "The pilot plan and their account notes in the CRM are up to date.", [{ id: "f1", name: "Halcyon kickoff agenda.pdf", size: 1_240_000, detail: "12 pages" }]),
			person("c4", 60 * 15 + 2, "Good. Post an update in their shared channel, and brief me every morning at 8."),
			reply("c5", 60 * 15, "Posted in #halcyon-shared."),
			{ _tag: "Event", id: "c6", at: at(60 * 15), icon: "routine", text: "Created routine", subject: "Morning briefing", routine: "briefing" },
			reply("c7", 60 * 15, "I'll brief you every day at 8:00 AM, starting tomorrow."),
			reply("c8", 4, "Morning check-in done. All on track, no blockers.\n\nInbox has two replies for you, and Recruiting's shortlist is ready."),
		],
		inbox: [
			person("i1", 60 * 2, "Clear what you can. Draft anything that needs me."),
			reply("i2", 16, "Archived 41. Three are left, and two need replies from you."),
			{
				_tag: "Action", id: "i3", at: at(15), title: "Reply to Priya Anand", tool: "mail.send",
				fields: [
					{ label: "To", value: "priya.anand@alder-supply.example" },
					{ label: "Subject", value: "Re: Remittance for invoice 4410" },
					{ label: "Message", value: "Hi Priya, thanks for the remittance. We've matched the $1,920.00 to invoice 4410 and marked it paid. No final notice will go out.\n\nBest,\nAda", kind: "long" },
				],
				choices: [{ id: "send", label: "Send", primary: true }, { id: "discard", label: "Discard", dismiss: true }],
				state: { _tag: "Pending" },
			},
		],
		recruiting: [
			person("r1", 60 * 26, "Find me five strong candidates for the design lead role."),
			reply("r2", 23, "Shortlist of 5 ready for your review. Jo Tanaka and Seán O'Brien stand out.", [{ id: "f2", name: "Design lead shortlist.pdf", size: 348_000, detail: "5 pages" }]),
		],
		bills: [
			person("b1", 60 * 27, "Pull this week's supplier invoices."),
			reply("b2", 60 * 26, "Pulled 7 invoices from vendor portals. Three are due Friday.", [{ id: "f3", name: "Invoices due Friday.csv", size: 4_200 }]),
		],
	}
	const agents = seats.map((seat): Agent => ({
		id: seat.id, name: seat.name, persona: seat.persona, status: seat.status, at: at(seat.ago),
		unread: seat.unread === true, state: seat.state ?? "done", pinned: seat.pinned === true,
	}))
	const sessions = Object.fromEntries(seats.map((seat) => [seat.id, {
		agent: seat.id, running: false, screen: screenOf(seat),
		entries: conversations[seat.id] ?? [reply(`${seat.id}-1`, seat.ago, seat.status)],
	} satisfies Session]))
	const run = (id: string, minutes: number) => ({ id, at: at(minutes), status: "succeeded" as const })
	return {
		agents,
		sessions,
		routines: {
			chief: [
				{ id: "briefing", name: "Morning briefing", active: true, schedules: ["Every day at 8:00 AM"], runs: [run("rb2", 45), run("rb1", 60 * 24 + 45)],
					instruction: "Check every agent's latest status, my calendar and my inbox. Send me a five-line briefing: what changed, what needs me today, and anything at risk." },
				{ id: "sweep", name: "Inbox sweep", active: true, schedules: ["Weekdays at 6:00 PM"], runs: [run("rs1", 60 * 15)],
					instruction: "Ask Inbox to archive what's handled and draft replies for anything waiting on me. List the drafts." },
				{ id: "weekly", name: "Weekly team update", active: false, schedules: ["Every Friday at 4:00 PM"], runs: [],
					instruction: "Write the weekly team update from the week's decisions and shipped work. Keep it under 200 words." },
			],
			night: [
				{ id: "digest", name: "Overnight digest", active: true, schedules: ["Every day at 6:00 AM"], runs: [run("rd1", 60 * 3)],
					instruction: "Read everything that came in overnight and write a digest for 7:00 AM: decisions first, then news." },
			],
		},
		memory: {
			chief: [
				{ id: "k1", text: "Ada prefers briefings as five short lines, newest first.", state: "remembered", savedAt: at(60 * 24 * 9), source: { label: "Chat" }, group: "How Ada works" },
				{ id: "k2", text: "Meetings only between 10:00 AM and 4:00 PM.", state: "remembered", savedAt: at(60 * 24 * 12), source: { label: "Chat" }, group: "How Ada works" },
				{ id: "k3", text: "Halcyon Health's IT lead is Marcus Lee.", state: "remembered", savedAt: at(60 * 15), source: { label: "Call notes" }, group: "Accounts" },
				{ id: "k4", text: "Board decks live in the Strategy folder.", state: "proposed", savedAt: at(60 * 3), source: { label: "Chat" }, group: "Accounts" },
			],
		},
		skills: {
			chief: [
				{ id: "board", name: "Board update", description: "Turns the month's numbers and decisions into a one-page board update.", enabled: true, origin: "Written by Ada", version: "v3" },
				{ id: "notes", name: "Meeting notes", description: "Writes notes with decisions and owners after each call.", enabled: true, origin: "Written by Ada", version: "v1" },
				{ id: "risks", name: "Risk sweep", description: "Flags any account with no reply in ten days.", enabled: false, draft: true, origin: "Proposed by Chief of Staff", version: "v1" },
			],
		},
	}
}

/** Suggestions on the new-agent pane: a face, a name and a job. */
export const suggestions = [
	{ id: "night-shift", name: "Night Shift", job: "Works overnight and preps your morning digest.", persona: { shape: "hexagon", color: "orange" } },
	{ id: "inbox-triage", name: "Inbox Triage", job: "Sorts your email and drafts replies in your voice.", persona: { shape: "cloud", color: "pink" } },
	{ id: "expenses", name: "Expenses", job: "Codes receipts and chases the missing ones.", persona: { shape: "triangle", color: "teal" } },
	{ id: "scheduler", name: "Scheduler", job: "Finds times, books rooms and moves meetings when plans change.", persona: { shape: "pill", color: "purple" } },
] as const
