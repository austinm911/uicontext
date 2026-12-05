import { addDays, type DateRange, daysBetween, epochDay } from "../../../dates/DateMath.ts"
import type { Activity, Customer, Day, Notice, Overview, Plan } from "../domain/Dashboard.ts"
import { billingHref, customerHref } from "../routes.ts"

// The sample company: 48 paying accounts, their timelines, and a year of revenue by day. Made up but
// steady: every figure is a fixed function of its index or of how many days before today it falls,
// so the demo reads the same on every load. Times are written against `sampleNow`
// (2026-11-30T13:45Z) and moved to the moment the service starts.

/** A fixed number in [0, 1) for `n`. */
export const unit = (n: number) => {
	const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453
	return x - Math.floor(x)
}

const DAY = 86_400_000
const at = (daysBefore: number, hour = 10) => new Date(Date.parse("2026-11-30T00:00:00.000Z") - daysBefore * DAY + hour * 3_600_000).toISOString()

const owners = ["Ada Okafor", "Marcus Chen", "Priya Bhatt", "Lena Hartmann"]
const countries = ["United States", "United Kingdom", "Germany", "Canada", "France", "Netherlands", "Australia", "Japan", "Brazil", "India"]
const firstNames = ["Maya", "Jonas", "Aiko", "Diego", "Fatima", "Noah", "Sofia", "Kwame", "Elena", "Ravi", "Hana", "Lucas"]
const lastNames = ["Patel", "Berg", "Tanaka", "Moreno", "Haddad", "Kim", "Rossi", "Mensah", "Novak", "Iyer", "Sato", "Silva"]

interface Story {
	readonly name: string
	readonly domain: string
	readonly plan: Plan
	readonly mrr: number
	readonly before: number
	readonly seats: number
	readonly used: number
	readonly health: number
	readonly status?: Customer["status"]
	readonly signedUp: number
	readonly lastActive: number
	readonly trialEnds?: number
}

// the accounts with a story: the ones the overview features
const stories: ReadonlyArray<Story> = [
	{ name: "Northwind Freight", domain: "northwind-freight.example", plan: "Enterprise", mrr: 12_400, before: 9_800, seats: 240, used: 231, health: 92, signedUp: 690, lastActive: 0 },
	{ name: "Bluefin Analytics", domain: "bluefin.example", plan: "Enterprise", mrr: 9_600, before: 9_600, seats: 180, used: 96, health: 41, signedUp: 540, lastActive: 6 },
	{ name: "Cedar & Pine Studio", domain: "cedarpine.example", plan: "Growth", mrr: 2_150, before: 2_150, seats: 40, used: 38, health: 64, status: "past_due", signedUp: 300, lastActive: 1 },
	{ name: "Lumio Health", domain: "lumio-health.example", plan: "Growth", mrr: 0, before: 0, seats: 25, used: 19, health: 78, status: "trial", signedUp: 9, lastActive: 0, trialEnds: -5 },
	{ name: "Harbor Logistics", domain: "harborlogistics.example", plan: "Enterprise", mrr: 7_800, before: 5_200, seats: 150, used: 149, health: 88, signedUp: 410, lastActive: 0 },
	{ name: "Pinecrest Schools", domain: "pinecrest.example", plan: "Growth", mrr: 1_480, before: 1_480, seats: 30, used: 12, health: 33, status: "cancelling", signedUp: 380, lastActive: 21 },
	{ name: "Quartz Robotics", domain: "quartz-robotics.example", plan: "Growth", mrr: 3_200, before: 1_600, seats: 60, used: 58, health: 85, signedUp: 220, lastActive: 0 },
	{ name: "Saffron Kitchens", domain: "saffronkitchens.example", plan: "Starter", mrr: 0, before: 0, seats: 5, used: 4, health: 70, status: "trial", signedUp: 3, lastActive: 0, trialEnds: -11 },
	{ name: "Meridian Legal", domain: "meridian-legal.example", plan: "Enterprise", mrr: 6_900, before: 6_900, seats: 120, used: 114, health: 81, status: "past_due", signedUp: 610, lastActive: 2 },
	{ name: "Oakridge Dental", domain: "oakridge-dental.example", plan: "Starter", mrr: 290, before: 290, seats: 6, used: 2, health: 38, signedUp: 140, lastActive: 34 },
	{ name: "Vela Space Systems", domain: "vela-space.example", plan: "Enterprise", mrr: 11_200, before: 11_200, seats: 200, used: 187, health: 90, signedUp: 820, lastActive: 0 },
	{ name: "Brightline Media", domain: "brightline-media.example", plan: "Growth", mrr: 1_950, before: 1_950, seats: 35, used: 31, health: 74, status: "past_due", signedUp: 260, lastActive: 3 },
]

const generatedNames = [
	"Atlas Ventures", "Birch Labs", "Copperleaf", "Driftwood Co", "Ember Finance", "Fieldstone", "Granite Works", "Halcyon Travel", "Ironbark", "Juniper Bio",
	"Kitefin", "Larkfield", "Mosaic Retail", "Nimbus Ops", "Orchard Farms", "Peregrine Air", "Quill Publishing", "Redwood Clinics", "Silverline", "Tidewater Energy",
	"Umber Design", "Verdant Grocers", "Willow Care", "Xenon Labs", "Yarrow Home", "Zephyr Apparel", "Alder Insurance", "Basalt Mining", "Cobalt Security", "Dune Outfitters",
	"Elm Street Bank", "Fjord Marine", "Glacier Water", "Hollow Pine", "Indigo Print", "Jasper Motors",
]

const slug = (name: string) => name.toLowerCase().replaceAll(/[^a-z0-9]+/gu, "-").replaceAll(/^-|-$/gu, "")

const fromStory = (s: Story, i: number): Customer => {
	const first = firstNames[i % firstNames.length]!
	const last = lastNames[(i * 5) % lastNames.length]!
	return {
		id: slug(s.name), name: s.name, domain: s.domain, plan: s.plan, status: s.status ?? "active", mrr: s.mrr, mrrBefore: s.before,
		seats: s.seats, seatsUsed: s.used, health: s.health, owner: owners[i % owners.length]!, country: countries[i % countries.length]!,
		contact: { name: `${first} ${last}`, email: `${first.toLowerCase()}@${s.domain}` },
		signedUp: at(s.signedUp, 9), lastActive: at(s.lastActive, 8 + (i % 6)),
		...(s.trialEnds === undefined ? {} : { trialEnds: at(s.trialEnds, 23) }),
	}
}

const generated = (name: string, i: number): Customer => {
	const r = unit(i + 101)
	const plan: Plan = r > 0.85 ? "Enterprise" : r > 0.4 ? "Growth" : "Starter"
	const seats = plan === "Enterprise" ? 80 + Math.round(unit(i + 7) * 120) : plan === "Growth" ? 15 + Math.round(unit(i + 7) * 40) : 3 + Math.round(unit(i + 7) * 7)
	const price = plan === "Enterprise" ? 48 : plan === "Growth" ? 42 : 29
	const mrr = seats * price
	const grew = unit(i + 13) > 0.75
	return fromStory({
		name, domain: `${slug(name)}.example`, plan, mrr, before: grew ? Math.round(mrr * 0.8) : mrr, seats, used: Math.round(seats * (0.55 + unit(i + 3) * 0.45)),
		health: Math.round(52 + unit(i + 17) * 46), signedUp: 40 + Math.round(unit(i + 29) * 700), lastActive: Math.round(unit(i + 41) * 9),
	}, i + stories.length)
}

/** Every account, written against the sample's today. */
export const sampleCustomers: ReadonlyArray<Customer> = [...stories.map(fromStory), ...generatedNames.map(generated)]

const longEmail = "bartholomew.fitzgerald@northwind-industries-holdings.example.com"

/**
 * The stress case: very long names and emails, a one-letter account, non-Latin and right-to-left
 * names, emoji, zero and huge numbers, an account using more seats than it pays for, and every status.
 */
export const worstCustomers: ReadonlyArray<Customer> = [
	{
		...sampleCustomers[0]!, id: "long", name: "Consolidated Intercontinental Freight & Logistics Holdings (Europe) GmbH", domain: "consolidated-intercontinental-freight-logistics.example",
		mrr: 1_284_000, mrrBefore: 990_000, seats: 25_000, seatsUsed: 24_310, owner: "Aleksandra Wiśniewska-Kowalczyk", country: "Bosnia and Herzegovina",
		contact: { name: "Christopher Alexander Montgomery III", email: longEmail },
	},
	{ ...sampleCustomers[1]!, id: "q", name: "Q", domain: "q.example", owner: "J", contact: { name: "Jo", email: "a@b.test" }, mrr: 1, mrrBefore: 0, seats: 1, seatsUsed: 1, health: 0 },
	{ ...sampleCustomers[2]!, id: "cjk", name: "株式会社サンプル商事", domain: "sample-shoji.example", contact: { name: "王秀英", email: "xiuying@sample-shoji.example" }, country: "Japan" },
	{ ...sampleCustomers[3]!, id: "rtl", name: "شركة نور الهدى للتجارة", domain: "noor-alhuda.example", contact: { name: "نور الهدى عبد الرحمن", email: "noor@noor-alhuda.example" }, status: "past_due", mrr: 12_345_678.9, mrrBefore: 12_345_678.9 },
	{ ...sampleCustomers[4]!, id: "emoji", name: "🦊 Fox & Friends Daycare", domain: "fox-friends.example", contact: { name: "👩🏽‍💻 Priya", email: "first.last+billing-notifications@example.com" }, status: "cancelling", seats: 10, seatsUsed: 1284 },
	{ ...sampleCustomers[5]!, id: "zero", name: "Benachrichtigungseinstellungen AG", domain: "benachrichtigungseinstellungen.example", mrr: 0, mrrBefore: 1_000_000, seats: 0, seatsUsed: 0, health: 100, contact: { name: "Đặng Thị Ngọc Hân", email: "han@benachrichtigungseinstellungen.example" } },
	...sampleCustomers,
]

/** What happened to an account, newest first. */
export const activityOf = (c: Customer): ReadonlyArray<Activity> => {
	const i = c.id.length
	const items: Array<Activity> = [{ id: `${c.id}-signup`, at: c.signedUp, kind: "signup", text: `Signed up on ${c.plan === "Enterprise" ? "a sales-led trial" : "a free trial"}` }]
	if (c.status !== "trial") {
		for (let m = 0; m < 5; m++) {
			const when = new Date(Date.parse("2026-11-30T00:00:00.000Z") - (m * 30 + 4 + (i % 9)) * DAY).toISOString()
			if (when <= c.signedUp) break
			const failed = m === 0 && c.status === "past_due"
			items.push({ id: `${c.id}-pay-${m}`, at: when, kind: failed ? "failed" : "payment", text: failed ? "Payment failed: the card was declined" : "Paid the monthly invoice" })
		}
	}
	if (c.mrr > c.mrrBefore) items.push({ id: `${c.id}-up`, at: at(12 + (i % 7), 15), kind: "upgrade", text: `Added ${Math.max(1, Math.round((c.mrr - c.mrrBefore) / 40))} seats` })
	if (c.health < 50) items.push({ id: `${c.id}-ticket`, at: at(3 + (i % 4), 11), kind: "ticket", text: "Opened a ticket: “Exports time out for large projects”" })
	items.push({ id: `${c.id}-invite`, at: at(20 + (i % 11), 14), kind: "invite", text: `${c.contact.name} invited 3 teammates` })
	items.push({ id: `${c.id}-login`, at: c.lastActive, kind: "login", text: `${c.contact.name} signed in` })
	return items.sort((a, b) => b.at.localeCompare(a.at))
}

/** The notifications the team sees, against the sample's today. */
export const sampleNotices: ReadonlyArray<Notice> = [
	{ id: "n1", actor: { id: "marcus", name: "Marcus Chen" }, action: "mentioned you on", target: "Bluefin Analytics", excerpt: "Usage halved since October. Can you set up a call?", at: "2026-11-30T13:20:00.000Z", read: false, mention: true, href: customerHref("bluefin-analytics") },
	{ id: "n2", actor: { id: "billing", name: "Billing" }, action: "couldn’t charge", target: "Cedar & Pine Studio", at: "2026-11-30T11:05:00.000Z", read: false, href: billingHref() },
	{ id: "n3", actor: { id: "priya", name: "Priya Bhatt" }, action: "added a note to", target: "Harbor Logistics", excerpt: "Renewal signed for two years.", at: "2026-11-30T09:40:00.000Z", read: false, href: customerHref("harbor-logistics") },
	{ id: "n4", actor: { id: "lena", name: "Lena Hartmann" }, action: "upgraded", target: "Quartz Robotics", at: "2026-11-29T16:10:00.000Z", read: true, href: customerHref("quartz-robotics") },
	{ id: "n5", actor: { id: "billing", name: "Billing" }, action: "flagged a cancellation from", target: "Pinecrest Schools", at: "2026-11-28T10:00:00.000Z", read: true, href: customerHref("pinecrest-schools") },
	{ id: "n6", actor: { id: "marcus", name: "Marcus Chen" }, action: "started a trial for", target: "Lumio Health", at: "2026-11-21T15:30:00.000Z", read: true, href: customerHref("lumio-health") },
]

/** The notifications of the stress case: long names, an unbroken email and URL, and a count of 1,284. */
export const worstNotices: ReadonlyArray<Notice> = [
	{ id: "w1", actor: { id: "aleksandra", name: "Aleksandra Wiśniewska-Kowalczyk" }, action: "mentioned you on", target: "Consolidated Intercontinental Freight & Logistics Holdings (Europe) GmbH", excerpt: `Forward the renewal to ${longEmail} and check https://example.com/workspaces/acme/projects/q3-launch/docs/9f8e7d6c5b4a?tab=comments&filter=unresolved before the call.`, at: "2026-11-30T13:44:00.000Z", read: false, mention: true, href: customerHref("long") },
	{ id: "w2", actor: { id: "billing", name: "Billing" }, action: "couldn’t charge 1,284 invoices for", target: "شركة نور الهدى للتجارة", at: "2026-11-30T11:05:00.000Z", read: false, href: billingHref() },
	{ id: "w3", actor: { id: "j", name: "J" }, action: "added a note to", target: "Q", excerpt: "ok", at: "2026-11-30T09:40:00.000Z", read: false, href: customerHref("q") },
	{ id: "w4", actor: { id: "fox", name: "🦊 Fox" }, action: "flagged a cancellation from", target: "🦊 Fox & Friends Daycare", at: "2026-11-29T16:10:00.000Z", read: true, href: customerHref("emoji") },
	...sampleNotices,
]

/**
 * Revenue by day for a period ending on or before `today`, and the period before it. `total` and
 * `count` are today's MRR and paying accounts; earlier days grow back toward them.
 */
export const overviewOf = (range: DateRange, today: string, total: number, count: number): Omit<Overview, "failed"> => {
	const length = daysBetween(range)
	const day = (date: string): Day => {
		const k = Math.max(0, epochDay(today) - epochDay(date))
		const wobble = 1 + 0.006 * (unit(k) - 0.5)
		return {
			date,
			mrr: Math.round((total / (1 + 0.0016 * k)) * wobble),
			customers: Math.max(0, Math.round(count - k * 0.05)),
			newMrr: Math.round((total / 300) * (0.4 + unit(k * 3 + 1))),
			churnedMrr: Math.round((total / 900) * (0.3 + unit(k * 7 + 2))),
		}
	}
	const days = Array.from({ length }, (_, i) => day(addDays(range.start, i)))
	const previous = Array.from({ length }, (_, i) => day(addDays(range.start, i - length)))
	const rates = (list: ReadonlyArray<Day>) => {
		const start = list[0]?.mrr ?? 0
		const churned = list.reduce((s, d) => s + d.churnedMrr, 0)
		const added = list.reduce((s, d) => s + d.newMrr, 0)
		const end = list.at(-1)?.mrr ?? 0
		return { churn: start === 0 ? 0 : (churned / start) * (30 / Math.max(1, list.length)), retention: start === 0 ? 1 : (end - added * 0.6) / start }
	}
	const now = rates(days)
	const before = rates(previous)
	return { days, previous, churn: now.churn, churnBefore: before.churn, retention: now.retention, retentionBefore: before.retention }
}
