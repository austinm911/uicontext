import { sampleNow } from "../../shared/clock.ts"
import type { SampleTime } from "../../shared/sample.ts"
import { type Address, type Attachment, type Draft, type Invite, type Label, me, type Message, type Outgoing, type Settings, type Thread } from "../domain/Mail.ts"

// The sample mailbox: a studio designer's week. About 120 messages in conversations with clients,
// teammates, family, a landlord, receipts, notifications and newsletters, written against
// `sampleNow` (a Monday afternoon) and moved to the reader's now. The stress case adds a 40-message
// conversation, one sent to 300 people, very long subjects, unbreakable addresses and other scripts;
// the empty mailbox has everything archived.

export interface MailState {
	readonly threads: ReadonlyArray<Thread>
	readonly labels: ReadonlyArray<Label>
	readonly drafts: ReadonlyArray<Draft>
	readonly outbox: ReadonlyArray<Outgoing>
	readonly settings: Settings
	readonly blocked: ReadonlyArray<string>
}

const written = Date.parse(sampleNow)
const minutes = (n: number) => new Date(written - n * 60_000).toISOString()
const hours = (n: number) => minutes(n * 60)
const days = (n: number, extraHours = 0) => minutes((n * 24 + extraHours) * 60)

const person = (name: string, email: string): Address => ({ name, email })
const priya = person("Priya Varma", "priya@tidewater.studio")
const theo = person("Theo Lindqvist", "theo@tidewater.studio")
const mateo = person("Mateo Alvarez", "mateo@tidewater.studio")
const jonah = person("Jonah Pierce", "jonah@fernhill.co")
const elif = person("Elif Kaya", "elif@fernhill.co")
const daniel = person("Daniel Cho", "dcho@harborlegal.com")
const hannah = person("Hannah Albrecht", "hannah.albrecht@lumenhealth.org")
const sofia = person("Sofia Marchetti", "sofia@copperleafprint.com")
const kenji = person("Kenji Morita", "kenji@orbitlabs.dev")
const grace = person("Grace Holloway", "grace@hollowayarchitects.com")
const mom = person("Ngozi Okafor", "ngozi.okafor@kitemail.net")
const tobi = person("Tobi Okafor", "tobi.okafor@kitemail.net")
const rae = person("Rae Thompson", "rae@elmstreetrentals.com")
const nadia = person("Nadia Farah", "nadia@ledgerline.tax")
const forge = person("Code review", "notifications@forge.tidewater.studio")
const bank = person("First Harbor Credit Union", "alerts@firstharbor.org")
const security = person("Account security", "no-reply@tidewater.studio")
const billing = person("Tidewater billing", "billing@tidewater.studio")
const slowType = person("Slow Type Weekly", "issue@slowtype.news")
const kerning = person("Kerning Club", "hello@kerningclub.org")
const hardware = person("Northgate Hardware", "orders@northgatehardware.com")
const bluefin = person("Bluefin Air", "receipts@bluefinair.com")
const grocer = person("Greenleaf Market", "receipts@greenleafmarket.com")
const transit = person("Cityline Transit", "updates@cityline.city")
const parcel = person("Swift Parcel", "tracking@swiftparcel.net")

/** Everyone the sample knows, for address suggestions: teammates and clients first. */
export const sampleContacts: ReadonlyArray<Address> = [priya, theo, mateo, jonah, elif, daniel, hannah, sofia, kenji, grace, mom, tobi, rae, nadia]

// A picture for an image attachment: soft shapes in a hue, drawn as SVG, so the sample needs no files.
const picture = (hue: number, shape: "arch" | "grid" | "wave" | "sun") => {
	const bg = `hsl(${hue} 45% 88%)`
	const fg = `hsl(${hue} 55% 42%)`
	const art = {
		arch: `<path d="M140 300V170a60 60 0 0 1 120 0v130z" fill="${fg}"/><rect x="60" y="300" width="280" height="12" fill="${fg}" opacity=".5"/>`,
		grid: Array.from({ length: 12 }, (_, i) => `<rect x="${60 + (i % 4) * 72}" y="${70 + Math.floor(i / 4) * 72}" width="56" height="56" rx="8" fill="${fg}" opacity="${0.35 + (i % 5) * 0.13}"/>`).join(""),
		wave: `<path d="M0 220c60-40 120-40 200 0s140 40 200 0v100H0z" fill="${fg}"/><circle cx="300" cy="100" r="34" fill="${fg}" opacity=".6"/>`,
		sun: `<circle cx="200" cy="170" r="80" fill="${fg}"/><rect x="0" y="250" width="400" height="70" fill="${fg}" opacity=".35"/>`,
	}[shape]
	return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="320" viewBox="0 0 400 320"><rect width="400" height="320" fill="${bg}"/>${art}</svg>`)}`
}

let fileId = 0
const file = (name: string, size: number, type: string, preview?: string): Attachment =>
	({ id: `f${++fileId}`, name, size, type, ...(preview === undefined ? {} : { preview }) })
const pdf = (name: string, kb: number) => file(name, kb * 1024, "application/pdf")
const image = (name: string, kb: number, hue: number, shape: "arch" | "grid" | "wave" | "sun") => file(name, kb * 1024, name.endsWith(".png") ? "image/png" : "image/jpeg", picture(hue, shape))

interface MessageInput {
	readonly from: Address
	readonly to?: ReadonlyArray<Address>
	readonly cc?: ReadonlyArray<Address>
	readonly at: string
	readonly body: string
	readonly quoted?: string
	readonly files?: ReadonlyArray<Attachment>
	readonly invite?: Invite
	readonly unread?: boolean
}

interface ThreadInput {
	readonly id: string
	readonly subject: string
	readonly kind?: Thread["kind"]
	readonly labels?: ReadonlyArray<string>
	readonly starred?: boolean
	readonly inbox?: boolean
	readonly spam?: boolean
	readonly trash?: boolean
	readonly snoozedUntil?: string
	readonly list?: string
	readonly messages: ReadonlyArray<MessageInput>
}

const thread = (input: ThreadInput): Thread => ({
	id: input.id,
	subject: input.subject,
	kind: input.kind ?? "person",
	labels: input.labels ?? [],
	starred: input.starred ?? false,
	inbox: input.inbox ?? true,
	spam: input.spam ?? false,
	trash: input.trash ?? false,
	snoozedUntil: input.snoozedUntil ?? null,
	list: input.list === undefined ? null : { name: input.list, unsubscribed: false },
	messages: input.messages.map((m, i): Message => ({
		id: `${input.id}m${i + 1}`,
		from: m.from,
		to: m.to ?? [me],
		cc: m.cc ?? [],
		at: m.at,
		body: m.body,
		quoted: m.quoted ?? null,
		attachments: m.files ?? [],
		invite: m.invite ?? null,
		unread: m.unread ?? false,
	})),
})

const labels: ReadonlyArray<Label> = [
	{ id: "clients", name: "Clients", color: "#2563eb" },
	{ id: "fernhill", name: "Fernhill", color: "#16a34a" },
	{ id: "finance", name: "Finance", color: "#d97706" },
	{ id: "travel", name: "Travel", color: "#7c3aed" },
	{ id: "family", name: "Family", color: "#db2777" },
	{ id: "hiring", name: "Hiring", color: "#0891b2" },
	{ id: "receipts", name: "Receipts", color: "#71717a" },
]

const sig = "Chioma Okafor\nDesign lead, Tidewater Studio"

const threads = (): ReadonlyArray<Thread> => [
	// --- today ---
	thread({ id: "t1", subject: "Fernhill homepage: last round of feedback", labels: ["clients", "fernhill"], messages: [
		{ from: me, to: [jonah], cc: [priya], at: days(3, 2), body: "Hi Jonah,\n\nHere’s v3 of the homepage with the new hero and the shorter product grid. The hero photo is a placeholder until the shoot on the 9th.\n\nCould you and Elif send notes by Friday? Then we can lock it next week.\n\nThanks,\nChioma", files: [image("homepage-v3.png", 812, 152, "grid")] },
		{ from: jonah, to: [me], cc: [priya, elif], at: days(2, 5), body: "Chioma, this is close. Two things from our side:\n\n1. The hero headline wraps to three lines on my laptop. Can it be two?\n2. We’d like the seasonal collection above the story section.\n\nElif has a few copy notes, she’ll reply here.", quoted: "Here’s v3 of the homepage with the new hero and the shorter product grid." },
		{ from: elif, to: [me, jonah], cc: [priya], at: days(1, 7), body: "Copy notes are in the doc, mostly small. The one bigger change: **“Made slowly, on purpose”** should be the headline, not the subhead.\n\nI attached the marked-up PDF.", files: [pdf("homepage-copy-notes.pdf", 245)], quoted: "Elif has a few copy notes, she’ll reply here." },
		{ from: me, to: [jonah, elif], cc: [priya], at: hours(20), body: "Got it, all three make sense. Moving the seasonal collection up pushes the story section below the fold on phones, so I tried a tighter version too. v4 attached with both options.", files: [image("homepage-v4-a.png", 904, 152, "grid"), image("homepage-v4-b.png", 918, 28, "arch")] },
		{ from: jonah, to: [me], cc: [priya, elif], at: minutes(25), body: "Option B. The tighter story section reads better anyway.\n\nIf we can see the final hero crop by Thursday we’re good to sign off. Nice work on this.", quoted: "v4 attached with both options.", unread: true },
	] }),
	thread({ id: "t2", subject: "Design review: Lumen onboarding flows", labels: ["clients"], messages: [
		{ from: priya, to: [me, theo, mateo], at: hours(1), unread: true, body: "Booking an hour to walk through the onboarding flows before we send them to Hannah. Bring the edge cases: no insurance on file, a family plan, and someone who skips the profile step.", invite: { title: "Design review: Lumen onboarding flows", start: days(-3, 0.25), end: days(-3, -0.75), location: "Studio, big table", organizer: priya, guests: 4, response: null } },
	] }),
	thread({ id: "t3", subject: "Master services agreement: redlines", labels: ["clients", "finance"], messages: [
		{ from: daniel, at: hours(30), body: "Chioma,\n\nAttached are our redlines on the Lumen MSA. The main points:\n\n- Payment terms moved from 45 to 30 days\n- The IP clause now assigns on final payment, not on delivery\n- Liability cap matches fees paid in the prior 12 months\n\nLet me know if you’d like to talk through any of it.\n\nDaniel", files: [pdf("Lumen-MSA-redlines.pdf", 412), file("Lumen-MSA-v3.docx", 88 * 1024, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")] },
		{ from: me, to: [daniel], at: hours(26), body: "Thanks Daniel. The payment terms and the IP change are fine. On the liability cap, could we make it fees paid under the relevant statement of work instead? That’s what we agreed with Hannah on the call.", quoted: "Liability cap matches fees paid in the prior 12 months" },
		{ from: daniel, at: hours(3), unread: true, body: "That works. I’ll send a clean copy for signature tomorrow morning.", quoted: "could we make it fees paid under the relevant statement of work instead?" },
	] }),
	thread({ id: "t4", subject: "Lunch Wednesday?", messages: [
		{ from: theo, at: hours(5), body: "The new noodle place on Alder opened. Wednesday at 12:30? Mateo’s in too." },
		{ from: me, to: [theo], cc: [mateo], at: hours(4.5), body: "Yes! I have a call until 12:15, so I’ll meet you there." },
	] }),
	thread({ id: "t5", subject: "[forge] Fix image cropping on high-density screens (#418)", kind: "notification", messages: [
		{ from: forge, at: hours(6), body: "**theo** requested your review on #418.\n\nCrops were computed in CSS pixels, so thumbnails came out blurry on 2x screens. This reads the device pixel ratio before cropping." },
		{ from: forge, at: hours(5.5), body: "**mateo** commented: Tested on my phone, the avatars look sharp now." },
		{ from: forge, at: hours(4), body: "**theo** pushed 2 commits: handle ratios above 3, add a test for the retina path." },
		{ from: forge, at: hours(2), unread: true, body: "**priya** approved these changes." },
	] }),
	thread({ id: "t6", subject: "Payment received: invoice 2049", kind: "notification", labels: ["finance"], messages: [
		{ from: billing, at: hours(7), body: "Lumen Health paid invoice 2049 for $14,800.00.\n\nIt was due Dec 4. The money should reach the studio account in 2 business days." },
	] }),
	// --- yesterday and this week ---
	thread({ id: "t7", subject: "Leftovers and Sunday", labels: ["family"], messages: [
		{ from: mom, at: days(2, 3), body: "Did you get home all right? You left half the jollof rice here. I’ll freeze it unless you come by." },
		{ from: me, to: [mom], at: days(2, 1), body: "Home safe! Freeze it, I’ll take it Sunday." },
		{ from: tobi, to: [mom, me], at: days(1, 10), body: "Wait, there’s leftover rice? I’m coming Sunday too." },
		{ from: mom, to: [me, tobi], at: days(1, 9), body: "There is enough for both of you if Tobi brings the plantains he promised last week." },
		{ from: tobi, to: [mom, me], at: days(1, 8), body: "Fine, fine. Plantains. 2pm?" },
		{ from: mom, to: [me, tobi], at: days(1, 2), unread: true, body: "2pm. Chioma, bring the photo album, Auntie wants to see the wedding pictures." },
	] }),
	thread({ id: "t8", subject: "Issue 112: Variable fonts in the wild", kind: "newsletter", list: "Slow Type Weekly", messages: [
		{ from: slowType, at: days(1, 5), unread: true, body: "## This week\n\nThree studios on shipping one variable font instead of twelve static files, and what it did to their page weight.\n\n- **A 70% smaller type budget**, measured on a news homepage\n- Optical sizes that change with the viewport\n- Why your fallback stack still matters\n\nPlus: a reader asks how to pair a grotesk with a slab." },
	] }),
	thread({ id: "t9", subject: "Your order has shipped", kind: "receipt", labels: ["receipts"], messages: [
		{ from: hardware, at: days(2, 2), body: "Order 58-11902 is on its way.\n\n- Cordless drill, 18V: $129.00\n- Wall anchors, 50 pack: $8.49\n\nTotal: $137.49" },
		{ from: parcel, at: days(1, 4), body: "Your package from Northgate Hardware is out for delivery. Expected by 8pm." },
	] }),
	thread({ id: "t10", subject: "Your trip to Lisbon: booking LX7QPR", kind: "receipt", labels: ["travel"], starred: true, messages: [
		{ from: bluefin, at: days(3, 6), body: "You’re going to Lisbon.\n\n**Dec 14** Departs 7:40 PM, arrives 8:05 AM (+1)\n**Dec 22** Departs 10:15 AM, arrives 2:30 PM\n\nSeat 14A on both flights. Check-in opens 24 hours before departure.", files: [pdf("Boarding-LX7QPR.pdf", 96), pdf("Receipt-LX7QPR.pdf", 54)] },
	] }),
	thread({ id: "t11", subject: "Portfolio reviews for the junior designer role", labels: ["hiring"], messages: [
		{ from: priya, to: [me, theo], at: days(4, 3), body: "We have 9 applicants through the first screen. I’ve split them so each of us reviews 6, with overlap on 3. Scores in the sheet by Friday please." },
		{ from: theo, to: [priya, me], at: days(4, 1), body: "On it. Is the rubric the same as last spring?" },
		{ from: priya, to: [theo, me], at: days(3, 9), body: "Same rubric, plus one line on how they explain a decision they’d change." },
		{ from: me, to: [priya, theo], at: days(2, 9), body: "Done with mine. Two stand out: the transit wayfinding project and the one with the ceramics shop. Happy to lead their second interviews.", files: [file("scores-chioma.csv", 3 * 1024, "text/csv")] },
	] }),
	thread({ id: "t12", subject: "Heating repair visit", messages: [
		{ from: rae, at: days(5, 4), body: "Hi Chioma, the technician can come Thursday between 9 and 11 to look at the radiator in the back bedroom. Will someone be home?" },
		{ from: me, to: [rae], at: days(5, 2), body: "Thursday works, I’ll work from home that morning. Thanks for getting it booked so fast." },
		{ from: rae, at: days(4, 6), body: "Great. He said it’s likely the valve, so it should be a short visit. I’ll text you his name." },
	] }),
	thread({ id: "t13", subject: "Brand guidelines, version 2", labels: ["clients"], messages: [
		{ from: hannah, at: days(6, 4), body: "Hi Chioma, here is the updated brand guide. The color section changed the most: the teal is a little darker so it passes contrast on white.", files: [pdf("Lumen-brand-guidelines-v2.pdf", 6_410), image("palette.png", 220, 178, "wave")] },
		{ from: me, to: [hannah], at: days(6, 1), body: "Thank you! The darker teal will make the onboarding buttons much easier. I’ll update our tokens this week." },
	] }),
	thread({ id: "t14", subject: "December meetup: the type of street signs", kind: "newsletter", list: "Kerning Club", messages: [
		{ from: kerning, at: days(6, 8), body: "Join us on **Dec 10 at 7pm** at the public library’s community room. Our speaker spent a year photographing hand-painted shop signs and will talk about what makes them legible from across the street.\n\nFree, as always. Bring a friend." },
	] }),
	// --- earlier ---
	thread({ id: "t15", subject: "Your November statement is ready", kind: "notification", labels: ["finance"], messages: [
		{ from: bank, at: days(9, 3), body: "Your statement for the card ending in 4417 is ready to view. Payment of $1,284.60 is due Dec 21." },
	] }),
	thread({ id: "t16", subject: "Annual report: print proofs", labels: ["clients"], messages: [
		{ from: sofia, at: days(10, 5), body: "Proofs for the annual report are attached. Please check the cover in particular, the uncoated stock makes the blue go a little darker.", files: [image("cover-proof.jpg", 1_920, 214, "sun"), image("spread-12-13.jpg", 2_480, 214, "grid")] },
		{ from: me, to: [sofia], at: days(10, 2), body: "The cover blue is darker than we want. Could we try it with 5% less cyan? Spreads look perfect." },
		{ from: sofia, at: days(9, 6), body: "Here is the cover with 5% less cyan.", files: [image("cover-proof-2.jpg", 1_880, 205, "sun")] },
		{ from: me, to: [sofia], at: days(9, 3), body: "That’s it. Approved for print." },
		{ from: sofia, at: days(8, 7), body: "Wonderful, it goes on press Monday. Delivery to the studio on the 4th." },
	] }),
	thread({ id: "t17", subject: "Q1 retainer proposal", starred: true, labels: ["clients"], messages: [
		{ from: me, to: [kenji], at: days(14, 3), body: "Hi Kenji,\n\nAs promised, here’s the proposal for a Q1 design retainer: two days a week across product and marketing, with a monthly review.", files: [pdf("Orbit-Labs-Q1-retainer.pdf", 318)] },
		{ from: kenji, at: days(12, 5), body: "Thanks Chioma. The scope looks right. Finance wants to know if the rate holds for Q2 if we renew." },
		{ from: me, to: [kenji], at: days(12, 2), body: "Yes, the rate holds through June if you renew by March 15." },
	] }),
	thread({ id: "t18", subject: "New sign-in on a Linux computer", kind: "notification", messages: [
		{ from: security, at: days(8, 1), body: "Your account was used to sign in on a Linux computer near Portland.\n\nIf this was you, there’s nothing to do. If not, change your password now." },
	] }),
	thread({ id: "t19", subject: "Photos from the reunion", labels: ["family"], messages: [
		{ from: tobi, to: [me, mom], at: days(12, 4), body: "Finally got these off my camera. The one of Auntie dancing is the best.", files: [image("reunion-01.jpg", 3_200, 28, "sun"), image("reunion-02.jpg", 2_950, 340, "wave"), image("reunion-03.jpg", 3_410, 95, "arch")] },
		{ from: mom, to: [tobi, me], at: days(12, 1), body: "Print the dancing one for me please!" },
		{ from: me, to: [tobi, mom], at: days(11, 8), body: "These are lovely. I’ll get it framed for Christmas." },
	] }),
	thread({ id: "t20", subject: "Service change on the 14 line this weekend", kind: "notification", messages: [
		{ from: transit, at: days(4, 7), body: "Buses on the 14 will detour around Alder St on Saturday and Sunday while crews repave the road. Stops between 3rd and 9th won’t be served." },
	] }),
	thread({ id: "t21", subject: "Weekly groceries receipt", kind: "receipt", labels: ["receipts"], messages: [
		{ from: grocer, at: days(1, 1), body: "Thanks for shopping with us.\n\n12 items, total $64.18. You saved $5.40 with member prices." },
	] }),
	thread({ id: "t22", subject: "Moodboard for the café rebrand", labels: ["clients"], messages: [
		{ from: grace, at: days(13, 6), body: "Hi Chioma, as discussed, here’s the moodboard for the café inside our new library building. We’re drawn to warm plaster tones and simple signage.", files: [image("moodboard.jpg", 2_100, 30, "arch")] },
		{ from: me, to: [grace], at: days(13, 2), body: "Love the plaster palette. I’ll put together three directions by next Friday." },
	] }),
	thread({ id: "t23", subject: "Type specimen for the café", labels: ["clients"], messages: [
		{ from: me, to: [grace], at: days(5, 7), body: "Grace, here are the three directions for the café. My favorite is the second: a warm serif for the name and a plain grotesk for the menu.", files: [image("direction-1.png", 640, 25, "arch"), image("direction-2.png", 702, 18, "sun"), image("direction-3.png", 655, 200, "wave")] },
		{ from: grace, at: days(5, 1), body: "The second one for us too. Could the serif be a touch heavier on the outdoor sign?" },
		{ from: me, to: [grace], at: days(4, 8), body: "Yes, I’ll try the semibold for signage and keep the regular indoors." },
		{ from: grace, at: days(3, 2), body: "Perfect. Our board meets on the 10th, I’ll show them then." },
	] }),
	thread({ id: "t24", subject: "Interview schedule for Thursday", labels: ["hiring"], messages: [
		{ from: mateo, to: [me], cc: [priya], at: days(2, 6), body: "I set up the second interviews: 10:00 with Ren (the wayfinding project) and 2:00 with Oli (the ceramics shop). Rooms are booked." },
		{ from: me, to: [mateo], cc: [priya], at: days(2, 5), body: "Thank you! Can you send both portfolios again so I have them on the morning?" },
		{ from: mateo, to: [me], cc: [priya], at: days(2, 4), body: "Here they are.", files: [pdf("Ren-portfolio.pdf", 14_800), pdf("Oli-portfolio.pdf", 9_300)] },
	] }),
	thread({ id: "t25", subject: "Photo shoot on the 9th: shot list", labels: ["fernhill"], messages: [
		{ from: elif, to: [me], cc: [jonah], at: days(3, 4), body: "Draft shot list for the shoot. Our photographer prefers natural light, so we start at 9." },
		{ from: me, to: [elif], cc: [jonah], at: days(3, 3), body: "Great list. Can we add two wide shots with room for the headline on the left? The hero needs them." },
		{ from: elif, to: [me], cc: [jonah], at: days(3, 1), body: "Added. I’ll also bring the linen backdrop." },
		{ from: jonah, to: [elif, me], at: days(2, 8), body: "I’ll be there from 10. Coffee is on us." },
	] }),
	thread({ id: "t26", subject: "Studio internet outage on Friday", kind: "notification", messages: [
		{ from: person("Studio office", "office@tidewater.studio"), to: [priya, theo, mateo, me], at: days(5, 9), body: "Our provider will replace the line on Friday between 1 and 3pm. Plan for no internet at the studio in that window." },
	] }),
	thread({ id: "t27", subject: "Book club: next pick", labels: ["family"], messages: [
		{ from: tobi, to: [me], at: days(9, 4), body: "Your turn to pick the book. Something shorter than last time, please." },
		{ from: me, to: [tobi], at: days(9, 2), body: "A short novel about a lighthouse keeper. 180 pages, I promise." },
		{ from: tobi, to: [me], at: days(8, 9), body: "Deal. Ordering it now." },
	] }),
	thread({ id: "t28", subject: "Feedback on my portfolio site", messages: [
		{ from: mateo, to: [me], at: days(4, 4), body: "Would you have 20 minutes this week to look at my portfolio site? I rewrote the case studies to lead with the problem." },
		{ from: me, to: [mateo], at: days(4, 2), body: "Of course. Thursday after lunch?" },
		{ from: mateo, to: [me], at: days(4, 1), body: "Perfect. Here’s the link to the staging version, it’s not public yet." },
		{ from: me, to: [mateo], at: days(1, 6), body: "Loved it. Two notes: cut the intro paragraph on each case study in half, and show the final screens earlier. The writing is clear and sounds like you." },
	] }),
	thread({ id: "t29", subject: "Is the bike still for sale?", messages: [
		{ from: person("Sam Okoro", "sam.okoro@kitemail.net"), at: days(6, 2), body: "Hi! Saw your note on the building board. Is the blue bike still for sale? I could come by on Saturday." },
		{ from: me, to: [person("Sam Okoro", "sam.okoro@kitemail.net")], at: days(6, 1), body: "It is! Saturday morning works. It’s in the basement storage, I’ll meet you at the front door at 10." },
		{ from: person("Sam Okoro", "sam.okoro@kitemail.net"), at: days(5, 8), body: "See you then. Cash okay?" },
	] }),
	// --- archived: in All mail and search, not the inbox ---
	thread({ id: "t48", subject: "Talk proposal: the type of street signs", inbox: false, messages: [
		{ from: me, to: [kerning], at: days(42, 3), body: "Hello, I’d like to propose a short talk for a future meetup: what hand-painted shop signs teach about legibility. About 20 minutes with photos." },
		{ from: kerning, at: days(41, 5), body: "That sounds wonderful. Would December work? We’d need a title and two sentences for the announcement." },
		{ from: me, to: [kerning], at: days(41, 2), body: "December works. Title: “Legible from across the street”. Two sentences to follow tomorrow." },
		{ from: kerning, at: days(40, 6), body: "Booked for Dec 10. Thank you!" },
	] }),
	thread({ id: "t42", subject: "Retainer: January planning", inbox: false, labels: ["clients"], messages: [
		{ from: kenji, at: days(35, 5), body: "Let’s plan January’s work at the start of the month. I’ll bring the roadmap." },
		{ from: me, to: [kenji], at: days(35, 3), body: "Sounds good. I’ll send an agenda the week before." },
		{ from: kenji, at: days(34, 8), body: "Also: could you look at our pricing page before then? It converts worse than the old one." },
		{ from: me, to: [kenji], at: days(34, 6), body: "Happy to. Send me the analytics for both versions and I’ll write up what I see." },
	] }),
	thread({ id: "t43", subject: "Lease renewal", inbox: false, messages: [
		{ from: rae, at: days(50, 4), body: "Your lease is up at the end of January. Would you like to renew for another year? The rent goes up 3%." },
		{ from: me, to: [rae], at: days(49, 6), body: "Yes, I’d like to renew. Could we sign in early January?" },
		{ from: rae, at: days(49, 2), body: "Of course, I’ll send the paperwork after the holidays." },
	] }),
	thread({ id: "t44", subject: "Paper samples", inbox: false, labels: ["clients"], messages: [
		{ from: sofia, at: days(28, 6), body: "I’ve posted samples of the three uncoated stocks we talked about. They should arrive Thursday." },
		{ from: me, to: [sofia], at: days(26, 3), body: "They arrived, thank you. The 120gsm feels right for the report." },
		{ from: sofia, at: days(26, 1), body: "Good choice, it takes the blue well." },
	] }),
	// --- archived: in All mail and search, not the inbox ---
	thread({ id: "t30", subject: "Kickoff notes: Fernhill relaunch", inbox: false, labels: ["fernhill"], messages: [
		{ from: me, to: [jonah, elif], cc: [priya], at: days(40, 2), body: "Thanks for the kickoff today. Notes:\n\n- Launch target: mid-January\n- Must keep: the founder story, the wholesale form\n- New: seasonal collections, a lighter checkout" },
		{ from: jonah, at: days(39, 5), body: "Perfect summary. Adding our shipping partner to the list of things to keep." },
		{ from: priya, to: [jonah, me, elif], at: days(39, 2), body: "Noted. I’ll share the timeline by Friday." },
	] }),
	thread({ id: "t31", subject: "Invoice 2031", kind: "notification", inbox: false, labels: ["finance"], messages: [
		{ from: billing, at: days(33, 4), body: "Orbit Labs paid invoice 2031 for $6,200.00." },
	] }),
	thread({ id: "t32", subject: "Can you send the logo files?", inbox: false, messages: [
		{ from: hannah, at: days(25, 3), body: "Our printer is asking for the logo as vector files. Could you send them?" },
		{ from: me, to: [hannah], at: days(25, 1), body: "Here you go: SVG and EPS for the full logo and the mark.", files: [file("lumen-logo.svg", 14 * 1024, "image/svg+xml"), file("lumen-logo.eps", 220 * 1024, "application/postscript")] },
		{ from: hannah, at: days(24, 8), body: "Thank you!" },
	] }),
	thread({ id: "t33", subject: "Studio plants", inbox: false, messages: [
		{ from: mateo, to: [me, priya, theo], at: days(20, 6), body: "Who is watering the plants over the holidays? I can do the first week." },
		{ from: theo, to: [mateo, me, priya], at: days(20, 5), body: "I’ll take the second week." },
		{ from: me, to: [mateo, theo, priya], at: days(20, 3), body: "Great. The fern by the window needs water twice a week, the rest once." },
	] }),
	thread({ id: "t34", subject: "Recommendation for an accountant?", inbox: false, labels: ["finance"], messages: [
		{ from: me, to: [grace], at: days(60, 4), body: "Do you still work with the accountant you mentioned in the spring? The studio needs someone for year-end." },
		{ from: grace, at: days(59, 8), body: "Yes, Nadia Farah at Ledgerline. She’s great with small studios. I’ll introduce you.", cc: [nadia] },
		{ from: nadia, to: [me], cc: [grace], at: days(58, 5), body: "Nice to meet you, Chioma. I’d be glad to help. Shall we find 30 minutes next week?" },
	] }),
	thread({ id: "t35", subject: "Issue 109: Grids that bend", kind: "newsletter", list: "Slow Type Weekly", inbox: false, messages: [
		{ from: slowType, at: days(22, 5), body: "On layouts that keep their rhythm when the text doesn’t fit, and three templates you can borrow." },
	] }),
	thread({ id: "t36", subject: "Issue 110: Numbers that line up", kind: "newsletter", list: "Slow Type Weekly", inbox: false, messages: [
		{ from: slowType, at: days(15, 5), body: "Tabular figures, when to use them, and the tables that taught us." },
	] }),
	thread({ id: "t37", subject: "Issue 111: Quiet interfaces", kind: "newsletter", list: "Slow Type Weekly", inbox: false, messages: [
		{ from: slowType, at: days(8, 5), body: "Why the calmest apps feel fast: fewer colors, fewer borders, more rhythm." },
	] }),
	thread({ id: "t38", subject: "Your receipt from Bluefin Air", kind: "receipt", inbox: false, labels: ["receipts", "travel"], messages: [
		{ from: bluefin, at: days(45, 2), body: "Receipt for your seat upgrade on booking HT2BNM: $45.00." },
	] }),
	thread({ id: "t39", subject: "Offsite in March?", inbox: false, messages: [
		{ from: priya, to: [me, theo, mateo], at: days(30, 7), body: "Thinking about a two-day offsite in March, somewhere we can walk. Ideas?" },
		{ from: mateo, to: [priya, me, theo], at: days(30, 5), body: "The coast! There’s a lodge near the lighthouse that takes groups." },
		{ from: theo, to: [priya, me, mateo], at: days(30, 4), body: "+1 to the coast. Not in a tent please." },
		{ from: me, to: [priya, theo, mateo], at: days(30, 1), body: "Coast, lodge, no tents. I can look into dates." },
	] }),
	thread({ id: "t40", subject: "[forge] Upgrade the build to the new bundler (#402)", kind: "notification", inbox: false, messages: [
		{ from: forge, at: days(18, 6), body: "**theo** merged #402 into main." },
	] }),
	thread({ id: "t41", subject: "[forge] Dark mode tokens (#409)", kind: "notification", inbox: false, messages: [
		{ from: forge, at: days(11, 7), body: "**mateo** requested your review on #409." },
		{ from: forge, at: days(11, 2), body: "**chioma** approved these changes." },
		{ from: forge, at: days(10, 8), body: "**mateo** merged #409 into main." },
	] }),
	// --- sent only ---
	thread({ id: "t45", subject: "Quote: packaging redesign", inbox: false, labels: ["clients"], messages: [
		{ from: me, to: [person("Lena Park", "lena@saltandember.com")], at: days(2, 4), body: "Hi Lena,\n\nThanks for the call. Attached is our quote for the packaging redesign: discovery, three directions, and production files for the four candle sizes.\n\nHappy to adjust the scope if the timeline is tight.\n\nChioma", files: [pdf("Salt-and-Ember-quote.pdf", 182)] },
	] }),
	// --- snoozed ---
	thread({ id: "t46", subject: "Documents for this year’s return", labels: ["finance"], inbox: false, snoozedUntil: days(-3, 5.75), messages: [
		{ from: nadia, at: days(7, 3), body: "Hi Chioma, when you have a moment, please upload the studio’s receipts for Q4 and your mileage log. No rush before December." },
	] }),
	thread({ id: "t47", subject: "Reminder: renew your passport", kind: "notification", inbox: false, snoozedUntil: days(-1, 5.75), messages: [
		{ from: person("Passport office", "reminders@passports.gov.example"), at: days(16, 3), body: "Your passport expires in 7 months. Some countries need 6 months left on it to enter." },
	] }),
	// --- spam and trash ---
	thread({ id: "t50", subject: "Congratulations!!! You’ve been selected for a FREE cruise", kind: "newsletter", inbox: false, spam: true, messages: [
		{ from: person("Holiday Rewards", "winner@holiday-rewards.biz"), at: days(1, 3), body: "Claim your free cruise now! Only pay port fees. Offer ends tonight." },
	] }),
	thread({ id: "t51", subject: "Action needed: verify your mailbox", kind: "notification", inbox: false, spam: true, messages: [
		{ from: person("Mail Admin", "admin@secure-mailbox-verify.co"), at: days(3, 1), body: "Your mailbox is almost full. Click here to verify your account or lose your messages." },
	] }),
	thread({ id: "t52", subject: "Black Friday: 40% off everything", kind: "newsletter", inbox: false, trash: true, messages: [
		{ from: hardware, at: days(3, 8), body: "Our biggest sale of the year starts now." },
	] }),
]

const settings = (): Settings => ({
	signatures: [
		{ id: "work", name: "Work", body: sig },
		{ id: "short", name: "Short", body: "Chioma" },
	],
	defaultSignature: "work",
	filters: [
		{ id: "fl1", query: "from:greenleafmarket.com", action: "label", label: "receipts" },
		{ id: "fl2", query: "from:forge.tidewater.studio is:unread", action: "markRead", label: null },
	],
	vacation: { on: false, start: "2026-12-14", end: "2026-12-22", subject: "Away until Dec 22", body: "Thanks for your message. I’m traveling until Dec 22 with little access to email. For anything urgent, write to priya@tidewater.studio.", contactsOnly: false },
})

const drafts = (): ReadonlyArray<Draft> => [
	{ id: "d1", thread: null, to: [hannah], cc: [priya], bcc: [], subject: "Onboarding flows for review", quoted: null, attachments: [], signature: "work",
		body: [{ id: "d1b1", type: "paragraph", content: [{ text: "Hi Hannah, the onboarding flows are ready for your review. The three cases we discussed are " }] }], updatedAt: hours(2) },
]

const outbox = (): ReadonlyArray<Outgoing> => [
	{ id: "o1", at: days(-1, -18.25 + 24), draft: { id: "o1", thread: null, to: [priya, theo, mateo], cc: [], bcc: [], subject: "This week at the studio", quoted: null, attachments: [], signature: "short", updatedAt: hours(3),
		body: [
			{ id: "o1b1", type: "paragraph", content: [{ text: "Morning! Plan for the week:" }] },
			{ id: "o1b2", type: "bulleted", content: [{ text: "Fernhill: final hero crop by Thursday" }] },
			{ id: "o1b3", type: "bulleted", content: [{ text: "Lumen: onboarding review, then send to Hannah" }] },
			{ id: "o1b4", type: "bulleted", content: [{ text: "Hiring: second interviews" }] },
		] } },
]

/** Moves the sample's times to the reader's now. */
const shift = (state: MailState, time: SampleTime): MailState => ({
	...state,
	threads: state.threads.map((t) => ({
		...t,
		snoozedUntil: t.snoozedUntil === null ? null : time.instant(t.snoozedUntil),
		messages: t.messages.map((m) => ({ ...m, at: time.instant(m.at), invite: m.invite === null ? null : { ...m.invite, start: time.instant(m.invite.start), end: time.instant(m.invite.end) } })),
	})),
	drafts: state.drafts.map((d) => ({ ...d, updatedAt: time.instant(d.updatedAt) })),
	outbox: state.outbox.map((o) => ({ ...o, at: time.instant(o.at), draft: { ...o.draft, updatedAt: time.instant(o.draft.updatedAt) } })),
})

export const seedState = (time: SampleTime): MailState =>
	shift({ threads: threads(), labels, drafts: drafts(), outbox: outbox(), settings: settings(), blocked: [] }, time)

/** Inbox zero: the same mail, all of it archived, nothing drafted or waiting. */
export const emptyState = (time: SampleTime): MailState =>
	shift({ threads: threads().map((t) => ({ ...t, inbox: false, snoozedUntil: null, messages: t.messages.map((m) => ({ ...m, unread: false })) })), labels, drafts: [], outbox: [], settings: settings(), blocked: [] }, time)

const firstNames = ["Ana", "Bo", "Chen", "Dara", "Emeka", "Farah", "Gus", "Hiro", "Ines", "Jae", "Kofi", "Lior", "Mina", "Nils", "Oona", "Pavel", "Quinn", "Rosa", "Sven", "Tala"]
const lastNames = ["Abara", "Berg", "Castillo", "Dubois", "Eze", "Fontaine", "García", "Holm", "Iyer", "Jansen", "Kowalski", "Larsen", "Moreau", "Novak", "Osei"]

/** The stress case: the sample, plus what breaks lists and readers. */
export const worstState = (time: SampleTime): MailState => {
	const base = threads()
	const everyone = Array.from({ length: 300 }, (_, i) => person(`${firstNames[i % 20]} ${lastNames[i % 15]}${i >= 20 ? ` ${Math.floor(i / 20) + 1}` : ""}`, `${firstNames[i % 20]!.toLowerCase()}.${lastNames[i % 15]!.toLowerCase().normalize("NFD").replace(/[^a-z]/gu, "")}${i}@tidewater.studio`))
	const long = person("Bartholomew Montgomery-Fitzwilliam the Third, Office of the Vice Provost for Interdisciplinary Graduate Studies", "bartholomew.montgomery-fitzwilliam.office-of-the-vice-provost@interdisciplinary-graduate-studies.university.example.org")
	const stress: ReadonlyArray<Thread> = [
		thread({ id: "w1", subject: "Launch checklist: daily thread", labels: ["fernhill", "clients"], starred: true, messages: Array.from({ length: 40 }, (_, i) => ({
			from: [jonah, me, elif, priya][i % 4]!,
			to: [me, jonah, elif, priya].filter((_, j) => j !== i % 4),
			at: minutes(60 * 24 * 20 - i * 60 * 12 + 10),
			body: i === 39 ? "Day 40: everything is green. We launch tomorrow at 9." : `Day ${i + 1}: ${["checked the redirects", "fixed two broken product links", "cleared the image cache", "reviewed the checkout copy", "tested the gift card flow"][i % 5]}. ${i % 3 === 0 ? "Nothing blocking." : "One small thing left for tomorrow."}`,
			unread: i >= 37,
			...(i % 9 === 4 ? { files: [image(`checklist-day-${i + 1}.png`, 300 + i, 150 + i * 4, "grid" as const)] } : {}),
			...(i > 0 ? { quoted: "Nothing blocking." } : {}),
		})) }),
		thread({ id: "w2", subject: "Holiday schedule and the studio’s year-end party", messages: [
			{ from: priya, to: everyone, at: hours(2.5), unread: true, body: "Hi all,\n\nThe studio closes Dec 24 and opens again Jan 4. The party is Dec 18 at 6pm, partners and kids welcome.\n\nReply with dietary needs by Friday." },
		] }),
		thread({ id: "w3", subject: "Re: Re: Fwd: Updated statement of work for the second phase of the Fernhill relaunch including the wholesale portal, the seasonal collections, the gift card program and the new checkout https://fernhill.co/projects/relaunch/phase-two/statement-of-work-v7-final-final.pdf", labels: ["fernhill", "clients", "finance", "hiring", "travel", "family"], messages: [
			{ from: long, to: [me], at: hours(1.5), unread: true, body: "Please see https://fernhill.co/projects/relaunch/phase-two/statement-of-work-v7-final-final-really-final-this-time.pdf and confirm.\n\nSupercalifragilisticexpialidociousandthensomeunbrokenwordthatkeepsgoingpasttheedge.", files: [file("Statement-of-work-for-the-second-phase-of-the-relaunch-including-everything-v7-final-final.pdf", 48_200_000, "application/pdf")] },
		] }),
		thread({ id: "w4", subject: "設計レビューのお知らせ 🎨 — مراجعة التصميم", messages: [
			{ from: person("佐藤 花子", "hanako.sato@tidewater.studio"), at: hours(4), body: "来週の設計レビューの資料を添付します。よろしくお願いします。\n\nمرحبا، مرفق ملفات المراجعة. 🙏" },
		] }),
		thread({ id: "w5", subject: "?", messages: [{ from: person("", "x@y.io"), at: hours(8), body: "" }] }),
		...Array.from({ length: 240 }, (_, i) => thread({ id: `w${100 + i}`, subject: `[forge] Build ${2000 + i} ${i % 7 === 0 ? "failed" : "passed"} on main`, kind: "notification", inbox: i < 60,
			messages: [{ from: forge, at: days(2 + Math.floor(i / 6), i % 6), body: `Build ${2000 + i} ${i % 7 === 0 ? "failed in the test step" : "passed"}.`, unread: i % 5 === 0 }] })),
	]
	return shift({ threads: [...stress, ...base], labels, drafts: drafts(), outbox: outbox(), settings: settings(), blocked: [] }, time)
}
