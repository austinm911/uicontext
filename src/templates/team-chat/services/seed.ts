import type { ChannelMessage } from "../../../kit/Channel.ts"
import type { SidebarSection } from "../../../kit/ChannelSidebar.ts"
import type { LinkPreview } from "../../../kit/MessageCards.ts"
import { fresh } from "../../shared/clock.ts"
import type { CallState, Conversation, Person } from "../domain/Chat.ts"

// Northwind Labs, the sample workspace the in-memory service starts from: about sixty people, the
// channels a product team keeps open all day, DMs and a group DM, threads, a CI bot posting builds,
// a standup bot, a calendar bot and a lunch poll. Times are written against Monday 13:45 UTC and
// moved to the moment the page loads. Delete this file once your backend serves real conversations.

const at = (iso: string) => fresh(iso)

export const workspaceName = "Northwind Labs"

const person = (id: string, name: string, title: string, timeZone: string, presence: Person["presence"], status?: Person["status"]): Person => ({
	id, name, kind: "person", title, timeZone, presence, ...(status === undefined ? {} : { status }),
})

export const me = person("maya", "Maya Chen", "Product designer", "America/Los_Angeles", "active")
export const ben = person("ben", "Ben Okafor", "Platform engineer", "Europe/Lisbon", "active", { emoji: "📍", text: "Lisbon (UTC+0)" })
export const mira = person("mira", "Mira Patel", "Design lead", "America/New_York", "active", { emoji: "🎧", text: "Heads down", until: at("2026-11-30T16:00:00.000Z") })
export const dana = person("dana", "Dana Ruiz", "Engineering manager", "America/Chicago", "active")
export const theo = person("theo", "Theo Grant", "Product marketing", "Europe/London", "away", { emoji: "🌴", text: "OOO until Mon" })
export const priya = person("priya", "Priya Nair", "Product manager", "Asia/Kolkata", "active")
export const sam = person("sam", "Sam Lee", "Customer support", "America/Denver", "offline")
export const lena = person("lena", "Lena Fischer", "Illustrator, Studio Brava", "Europe/Berlin", "active")

const app = (id: string, name: string, title: string): Person => ({ id, name, kind: "integration", title, presence: "active" })
export const ci = app("ci", "CI", "Builds and deploys")
export const standup = app("standup", "Standup", "Asks the daily questions")
export const calendar = app("calendar", "Calendar", "Meeting reminders")
export const lunch = app("lunch", "Lunch Poll", "Polls")

export const people: ReadonlyArray<Person> = [me, ben, mira, dana, theo, priya, sam, lena, ci, standup, calendar, lunch]

const ids = (...ps: ReadonlyArray<Person>) => ps.map((p) => p.id)
const everyone = ids(me, ben, mira, dana, theo, priya, sam)

export const conversations: ReadonlyArray<Conversation> = [
	{ id: "general", name: "general", kind: "public", topic: "Company-wide news and questions. Everyone's here.", members: everyone, memberCount: 58 },
	{ id: "announcements", name: "announcements", kind: "public", topic: "Big news only. Replies go in threads.", readOnly: true, members: everyone, memberCount: 58 },
	{ id: "design-crit", name: "design-crit", kind: "public", topic: "Post work in progress. Be kind, be specific.", members: ids(me, mira, theo, dana, priya, ben), memberCount: 14 },
	{ id: "eng-platform", name: "eng-platform", kind: "public", topic: "Builds, deploys, and the infra that runs them. On call: Ben.", members: ids(me, ben, dana, sam), memberCount: 23 },
	{ id: "launch-q3", name: "launch-q3", kind: "private", topic: "Q3 launch on September 18. Shared with Studio Brava.", members: ids(me, priya, lena, mira, theo, dana), memberCount: 9 },
	{ id: "incidents", name: "incidents", kind: "public", topic: "Something broken for customers? Post here first.", members: everyone, memberCount: 31 },
	{ id: "random", name: "random", kind: "public", topic: "Dogs, lunch, croissants.", members: everyone, memberCount: 52 },
	{ id: "customer-feedback", name: "customer-feedback", kind: "public", topic: "What customers ask for, in their words.", members: ids(me, sam, priya, theo), memberCount: 17 },
	{ id: "dm-ben", name: ben.name, kind: "dm", members: ids(me, ben), memberCount: 2 },
	{ id: "dm-mira", name: mira.name, kind: "dm", members: ids(me, mira), memberCount: 2 },
	{ id: "group-review", name: "Mira Patel, Dana Ruiz", kind: "group", members: ids(me, mira, dana), memberCount: 3 },
	{ id: "dm-theo", name: theo.name, kind: "dm", members: ids(me, theo), memberCount: 2 },
	{ id: "app-ci", name: ci.name, kind: "app", members: ids(me, ci), memberCount: 2 },
	{ id: "app-standup", name: standup.name, kind: "app", members: ids(me, standup), memberCount: 2 },
]

/** Which person a DM is with: drives its face and presence. */
export const dmPerson: Readonly<Record<string, string>> = { "dm-ben": "ben", "dm-mira": "mira", "dm-theo": "theo", "app-ci": "ci", "app-standup": "standup" }

/** The sidebar's sections, in order; the reader can fold them and move rows between them. */
export const sections: ReadonlyArray<Pick<SidebarSection, "id" | "label" | "collapsed"> & { readonly rows: ReadonlyArray<string> }> = [
	{ id: "starred", label: "Starred", rows: ["design-crit"] },
	{ id: "launch", label: "Launch", rows: ["launch-q3", "incidents"] },
	{ id: "channels", label: "Channels", rows: ["general", "announcements", "eng-platform", "random", "customer-feedback"] },
	{ id: "dms", label: "Direct messages", rows: ["dm-ben", "group-review", "dm-mira", "dm-theo"] },
	{ id: "apps", label: "Apps", rows: ["app-ci", "app-standup"] },
]

/** A small picture as a data URL, so the sample works offline. */
const art = (label: string, hue: number) =>
	`data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 70% 62%)"/><stop offset="1" stop-color="hsl(${(hue + 50) % 360} 70% 38%)"/></linearGradient></defs><rect width="640" height="400" fill="url(#g)"/><rect x="56" y="64" width="528" height="56" rx="12" fill="white" opacity=".9"/><rect x="56" y="148" width="250" height="188" rx="14" fill="white" opacity=".75"/><rect x="334" y="148" width="250" height="188" rx="14" fill="white" opacity=".55"/><text x="76" y="101" font-family="system-ui,sans-serif" font-size="22" font-weight="600" fill="#18181b">${label}</text></svg>`)}`

/** What the sample knows about the links people paste. */
export const unfurls: Readonly<Record<string, LinkPreview>> = {
	"https://design.northwind.dev/files/pricing-v4": {
		url: "https://design.northwind.dev/files/pricing-v4",
		site: "Northwind Design",
		title: "Pricing v4: mobile",
		description: "Comparison table with sticky plan names, three breakpoints, and the annual toggle.",
		image: art("Pricing v4", 250),
	},
	"https://status.northwind.dev/incidents/1142": {
		url: "https://status.northwind.dev/incidents/1142",
		site: "Northwind Status",
		title: "Delayed sign-in emails (resolved)",
		description: "Between 08:10 and 08:25 UTC some sign-in emails arrived late.",
	},
	"https://docs.northwind.dev/launch/q3": {
		url: "https://docs.northwind.dev/launch/q3",
		site: "Northwind Docs",
		title: "Q3 launch plan",
		description: "Dates, owners and the press plan for the September 18 launch.",
	},
}

/** The preview for a link the sample doesn't know: its host, as the title. */
export const unfurlOf = (url: string): LinkPreview | undefined => {
	const known = unfurls[url]
	if (known !== undefined) return known
	try {
		const parsed = new URL(url)
		return { url, site: parsed.hostname.replace(/^www\./u, ""), title: decodeURIComponent(parsed.pathname.split("/").filter((p) => p !== "").at(-1) ?? parsed.hostname).replaceAll("-", " ") }
	} catch {
		return undefined
	}
}

type Seed = Omit<ChannelMessage, "replies" | "mentioned"> & { readonly reactedBy?: Readonly<Record<string, ReadonlyArray<string>>> }

const msg = (id: string, who: Person, when: string, body: string, extra: Partial<Seed> = {}): Seed => ({
	id, actor: { id: who.id, name: who.name, kind: who.kind }, at: at(when), body, ...extra,
})

const names = (...ps: ReadonlyArray<Person>) => ps.map((p) => p.name)

export const messages: Readonly<Record<string, ReadonlyArray<Seed>>> = {
	general: [
		msg("general-1", dana, "2026-11-27T16:02:00.000Z", "Reminder: offices are closed Thursday. Please ship nothing risky Wednesday afternoon 🙏", {
			reactedBy: { "👍": names(ben, mira, theo, priya, sam, lena), "🙏": names(ben, priya) },
		}),
		msg("general-2", standup, "2026-11-30T09:00:00.000Z", "", {
			card: { title: "Monday standup", text: "What did you finish, what's next, and is anything in your way?", tone: "info",
				actions: [{ id: "answer-standup", label: "Answer", primary: true }], footer: "6 of 14 answered" },
		}),
		msg("general-3", priya, "2026-11-30T09:15:00.000Z", "Welcome @Lena Fischer from Studio Brava! She's drawing the Q3 launch visuals. Say hi in #launch-q3 👋", {
			reactedBy: { "👋": names(ben, mira, dana, theo, sam), "🎉": names(dana, mira) },
		}),
		msg("general-4", lunch, "2026-11-30T12:40:00.000Z", "", {
			card: { title: "Team lunch on Wednesday", text: "Pick one. The poll closes Tuesday at noon.", tone: "neutral",
				actions: [{ id: "vote-tacos", label: "🌮 Tacos · 5" }, { id: "vote-ramen", label: "🍜 Ramen · 8" }, { id: "vote-salad", label: "🥗 Salads · 2" }],
				footer: "15 votes" },
		}),
		msg("general-5", dana, "2026-11-30T13:20:00.000Z", "Heads up: the third-floor Wi-Fi gets swapped this afternoon. Expect a few drops around 3."),
	],
	announcements: [
		msg("announcements-1", dana, "2026-11-26T17:00:00.000Z", "The Q3 launch date is set: **September 18**. Plans and owners are in #launch-q3.", {
			reactedBy: { "🚀": names(ben, mira, theo, priya, sam, lena, me) },
		}),
		msg("announcements-2", priya, "2026-11-30T10:00:00.000Z", "The new expense policy is live. In short: meals under $40 need no receipt.", {
			attachments: [{ id: "policy", name: "Expense-policy-2026-v3.pdf", size: 412_000, type: "application/pdf", href: "#" }],
			reactedBy: { "✅": names(ben, dana, theo) },
		}),
	],
	"design-crit": [
		msg("design-crit-1", mira, "2026-11-27T15:10:00.000Z", "Pricing page v4 is up for crit. Focus on the comparison table, please.", {
			attachments: [{ id: "pricing", name: "pricing-v4-desktop.png", size: 1_240_000, type: "image/png", href: art("Pricing v4", 250) }],
		}),
		msg("design-crit-2", theo, "2026-11-27T15:42:00.000Z", "Final copy for the pricing page? Draft attached.", {
			attachments: [{ id: "copy", name: "Pricing copy - final - v7 (Theo's edits).docx", size: 86_000, type: "application/msword", href: "#" }],
			reactedBy: { "👍": names(mira, ben, priya, dana) },
		}),
		msg("design-crit-3", me, "2026-11-30T09:40:00.000Z", "The table feels dense on a phone. What if the plan names stick while you scroll?", {
			reactedBy: { "👀": names(mira, dana), "💯": names(theo) },
		}),
		msg("design-crit-4", mira, "2026-11-30T11:05:00.000Z", "@Maya Chen love it. Can you mock the sticky header for tomorrow's review?"),
		msg("design-crit-5", mira, "2026-11-30T11:06:00.000Z", "Here's the file: https://design.northwind.dev/files/pricing-v4", { pinned: true }),
		msg("design-crit-6", calendar, "2026-11-30T13:35:00.000Z", "", {
			card: { title: "Design review starts in 10 min", text: "Pricing page v4 · Mira, Dana, Theo, you", tone: "info", actions: [{ id: "join-call", label: "Join", primary: true }] },
		}),
	],
	"eng-platform": [
		msg("eng-platform-1", ci, "2026-11-27T18:20:00.000Z", "", {
			card: { title: "Build #1281 passed", tone: "success", fields: [{ label: "Branch", value: "main" }, { label: "Commit", value: "8f2c1d4 Raise the retry budget" }, { label: "Took", value: "6m 12s" }] },
		}),
		msg("eng-platform-2", ben, "2026-11-30T09:30:00.000Z", "Staging deploy failed at migration 0042, rolling back", { reactedBy: { "👀": names(dana, sam, me) } }),
		msg("eng-platform-3", ci, "2026-11-30T09:31:00.000Z", "", {
			card: { title: "Deploy #482 to staging failed", tone: "danger",
				fields: [{ label: "Step", value: "migrate" }, { label: "Error", value: "0042_add_invoice_index: lock timeout" }, { label: "Commit", value: "c41a9e0" }],
				actions: [{ id: "view-logs", label: "View logs" }, { id: "retry-deploy", label: "Retry deploy", primary: true }] },
		}),
		msg("eng-platform-4", ci, "2026-11-30T12:10:00.000Z", "", {
			card: { title: "Build #1284 passed", tone: "success", fields: [{ label: "Branch", value: "fix/0042-lock" }, { label: "Commit", value: "1d07b3f Split the invoice index" }, { label: "Took", value: "5m 48s" }] },
		}),
		msg("eng-platform-5", dana, "2026-11-30T13:30:00.000Z", "Rollback done, staging is green again. Retro tomorrow at 10.", { reactedBy: { "🙌": names(ben, sam) } }),
	],
	"launch-q3": [
		msg("launch-q3-1", priya, "2026-11-27T11:00:00.000Z", "Launch checklist v2 is attached. Owners are in column C. Plan: https://docs.northwind.dev/launch/q3", {
			attachments: [{ id: "checklist", name: "Q3-launch-checklist.xlsx", size: 88_000, type: "application/vnd.ms-excel", href: "#" }],
		}),
		msg("launch-q3-2", me, "2026-11-30T09:20:00.000Z", "Hero illustration direction is set: we're going with the night-sky version ✨", { reactedBy: { "🎉": names(priya, lena) } }),
		msg("launch-q3-3", lena, "2026-11-30T11:40:00.000Z", "@Maya Chen the hero shots are in the shared folder, two crops each.", {
			attachments: [{ id: "hero", name: "hero-night-sky-crop-a.png", size: 2_300_000, type: "image/png", href: art("Hero, crop A", 230) }],
		}),
		msg("launch-q3-4", priya, "2026-11-30T13:05:00.000Z", "Press embargo lifts at 9 AM Eastern on the 18th."),
	],
	incidents: [
		msg("incidents-1", sam, "2026-11-29T08:30:00.000Z", "Resolved: sign-in emails were up to 15 minutes late. https://status.northwind.dev/incidents/1142", { reactedBy: { "✅": names(ben, dana, priya) } }),
		msg("incidents-2", sam, "2026-11-30T11:55:00.000Z", "@Maya Chen customers say the upgrade dialog is cut off on tablets. Screenshot in the thread."),
	],
	random: [
		msg("random-1", theo, "2026-11-27T09:12:00.000Z", "Who left 40 croissants in the kitchen? 🥐🥐🥐"),
		msg("random-2", ben, "2026-11-30T12:30:00.000Z", "🐶"),
		msg("random-3", dana, "2026-11-30T12:31:00.000Z", "🐶🐶🐶"),
	],
	"customer-feedback": [
		msg("customer-feedback-1", sam, "2026-11-30T08:45:00.000Z", "Three customers this week asked for single sign-on on the Team plan."),
	],
	"dm-ben": [
		msg("dm-ben-1", me, "2026-11-27T17:05:00.000Z", "Thanks for fixing the CSV export!"),
		msg("dm-ben-2", ben, "2026-11-27T17:09:00.000Z", "Anytime 🙂"),
		msg("dm-ben-3", ben, "2026-11-30T13:38:00.000Z", "can you hop on a quick call?"),
	],
	"dm-mira": [
		msg("dm-mira-1", mira, "2026-11-27T13:00:00.000Z", "Sending the crit notes after lunch."),
		msg("dm-mira-2", me, "2026-11-27T13:02:00.000Z", "👍"),
	],
	"group-review": [
		msg("group-review-1", dana, "2026-11-30T10:30:00.000Z", "Can we move the launch review to Wednesday?"),
		msg("group-review-2", mira, "2026-11-30T10:41:00.000Z", "Works for me. Maya?"),
	],
	"dm-theo": [
		msg("dm-theo-1", theo, "2026-11-25T16:00:00.000Z", "Out until Monday. Copy questions can wait, promise."),
	],
	"app-ci": [
		msg("app-ci-1", ci, "2026-11-30T12:10:00.000Z", "", { card: { title: "Your build #1284 passed", tone: "success", fields: [{ label: "Branch", value: "fix/0042-lock" }] } }),
	],
	"app-standup": [
		msg("app-standup-1", standup, "2026-11-30T09:00:00.000Z", "Morning! What did you finish Friday, and what's next today?"),
	],
}

/** Each thread's replies, by the message that started it. */
export const threads: Readonly<Record<string, ReadonlyArray<Seed>>> = {
	"design-crit-2": [
		msg("design-crit-2-r1", mira, "2026-11-27T16:00:00.000Z", "Looks good. One nit: “per seat” → “per person”."),
		msg("design-crit-2-r2", me, "2026-11-27T16:12:00.000Z", "Agreed, “per person” reads warmer."),
		msg("design-crit-2-r3", theo, "2026-11-30T10:20:00.000Z", "Updated. Locking it."),
	],
	"eng-platform-2": [
		msg("eng-platform-2-r1", ben, "2026-11-30T09:33:00.000Z", "Lock timeout on the invoices table. Production hasn't run it yet."),
		msg("eng-platform-2-r2", me, "2026-11-30T09:40:00.000Z", "Does this block the pricing preview on staging?"),
		msg("eng-platform-2-r3", ben, "2026-11-30T09:42:00.000Z", "Yes, until the rollback finishes. About 20 minutes."),
		msg("eng-platform-2-r4", dana, "2026-11-30T09:50:00.000Z", "Let's split the index into its own migration and build it concurrently."),
		msg("eng-platform-2-r5", ben, "2026-11-30T12:05:00.000Z", "Split done, build #1284 is green."),
		msg("eng-platform-2-r6", dana, "2026-11-30T12:20:00.000Z", "Ship it tomorrow morning, not today. The preview is back up."),
	],
	"incidents-2": [
		msg("incidents-2-r1", sam, "2026-11-30T11:56:00.000Z", "From two customers, both in landscape.", {
			attachments: [{ id: "tablet", name: "upgrade-dialog-tablet.png", size: 640_000, type: "image/png", href: art("Upgrade dialog", 20) }],
		}),
	],
}

/** The last message the reader has read in each conversation; the rest are unread. */
export const lastRead: Readonly<Record<string, string | null>> = {
	general: "general-3",
	announcements: "announcements-1",
	"design-crit": "design-crit-3",
	"eng-platform": "eng-platform-2",
	"launch-q3": "launch-q3-2",
	incidents: "incidents-1",
	random: "random-1",
	"customer-feedback": null,
	"dm-ben": "dm-ben-2",
	"dm-mira": null,
	"group-review": null,
	"dm-theo": null,
	"app-ci": null,
	"app-standup": null,
}

/** The last reply the reader has read in each thread they're in. */
export const threadRead: Readonly<Record<string, string>> = {
	"design-crit-2": "design-crit-2-r2",
	"eng-platform-2": "eng-platform-2-r4",
}

export const muted: ReadonlyArray<string> = ["random"]

/** The call going on in #design-crit when the page loads. */
export const call: CallState = {
	conversation: "design-crit",
	startedAt: at("2026-11-30T13:41:00.000Z"),
	participants: [
		{ id: mira.id, name: mira.name, speaking: true },
		{ id: dana.id, name: dana.name, muted: true },
	],
}

/** What other people answer in a DM, so a conversation with the sample feels alive. */
export const replyFor = (conversation: string, text: string) =>
	conversation === "dm-ben"
		? /call|yes|sure|ok/iu.test(text) ? "Great, starting one now." : "Sounds good. I'll check after this deploy."
		: conversation === "dm-mira" ? "On it after the review 👍"
		: conversation === "group-review" ? "Wednesday works. I'll move the invite."
		: undefined

/** Who answers in a conversation, by its id. */
export const replierOf: Readonly<Record<string, Person>> = { "dm-ben": ben, "dm-mira": mira, "group-review": dana }
