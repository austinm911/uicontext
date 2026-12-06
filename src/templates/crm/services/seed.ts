import { addDays } from "../../../dates/DateMath.ts"
import type { SavedView } from "../../../domain/Record.ts"
import type { SampleTime } from "../../shared/sample.ts"
import { type Company, type Deal, type Person, type Source, type Stage, startingViews, type Task, team, type Touch } from "../domain/Crm.ts"

// The sample book of business: 40 companies, 80 people, 60 deals, and the emails, calls, meetings
// and notes between them. Everything is made from fixed lists and a counter, so every load is the
// same, and every time is written as days before or after the sample's today, then moved to the
// real today by `time`. `worst` is the stress case: a thousand deals, very long and non-Latin
// names, an unbreakable email and amounts in the millions. `empty` is a new workspace.

export interface CrmState {
	readonly companies: ReadonlyArray<Company>
	readonly people: ReadonlyArray<Person>
	readonly deals: ReadonlyArray<Deal>
	readonly touches: ReadonlyArray<Touch>
	readonly tasks: ReadonlyArray<Task>
	readonly views: ReadonlyArray<SavedView>
}

/** The sample's today, before it's moved to the real one. */
const today = "2026-11-30"

const companyNames = [
	"Bramblewood Logistics", "Copperline Analytics", "Harrow & Finch Legal", "Northfield Dental Group", "Quillmark Publishing",
	"Saltmarsh Foods", "Tallgrass Energy Co-op", "Verdant Clinics", "Ironbridge Manufacturing", "Lakeshore Credit Union",
	"Meadowlark Schools", "Pinecrest Hotels", "Riverstone Insurance", "Silverbirch Retail", "Stonegate Property",
	"Thistle & Rye Bakeries", "Upland Outdoor Supply", "Wavecrest Media", "Westmere Biotech", "Foxglove Pharmacy",
	"Granite Peak Engineering", "Hollowbrook Farms", "Juniper Health", "Kestrel Aviation Services", "Larchmont Architects",
	"Marigold Events", "Nettlefield Robotics", "Oakhaven Senior Living", "Palisade Freight", "Redfern Accounting",
	"Sable Coast Seafood", "Tamarind Kitchens", "Underhill Brewing", "Vantage Point Security", "Willowmere Veterinary",
	"Yarrow Labs", "Zephyr Wind Systems", "Ashgrove Learning", "Bellwether Staffing", "Cinderhill Ceramics",
]
const industries = ["Logistics", "Software", "Legal", "Healthcare", "Media", "Food and beverage", "Energy", "Healthcare", "Manufacturing", "Financial services",
	"Education", "Hospitality", "Insurance", "Retail", "Real estate", "Food and beverage", "Retail", "Media", "Biotech", "Healthcare",
	"Engineering", "Agriculture", "Healthcare", "Aviation", "Architecture", "Events", "Robotics", "Senior care", "Logistics", "Accounting",
	"Food and beverage", "Food and beverage", "Food and beverage", "Security", "Veterinary", "Biotech", "Energy", "Education", "Staffing", "Manufacturing"]
const places = ["Denver, CO", "Austin, TX", "Portland, OR", "Columbus, OH", "Raleigh, NC", "Minneapolis, MN", "Toronto, ON", "Dublin, Ireland",
	"Leeds, UK", "Melbourne, Australia", "Lisbon, Portugal", "Chicago, IL", "Boston, MA"]
const firstNames = ["Avery", "Nadia", "Tomás", "Grace", "Oluwaseun", "Hannah", "Rafael", "Mei", "Elliot", "Ines", "Darius", "Leah", "Yusuf", "Clara",
	"Mateo", "Aisha", "Henrik", "Nora", "Kwame", "Lucia", "Felix", "Sana", "Owen", "Mira", "Arjun", "Beatrice", "Diego", "Freya", "Jonah", "Amara",
	"Samuel", "Ingrid", "Theo", "Leila", "Marco", "Hazel", "Ravi", "Elena", "Callum", "Zainab"]
const lastNames = ["Okafor", "Lindqvist", "Brennan", "Castillo", "Nakamura", "Adeyemi", "Fischer", "Moreau", "Haddad", "Kowalski", "Sullivan", "Reyes",
	"Bergström", "Mensah", "Duarte", "Kapoor", "Novak", "Whitfield", "Abara", "Sato", "Delgado", "Ferreira", "Hughes", "Ivanova", "Laurent", "Ostrowski",
	"Park", "Quinn", "Rossi", "Tanaka", "Vance", "Yilmaz", "Zhang", "Ahmed", "Becker", "Conti", "Dubois", "Engel", "Garza", "Holm"]
const titles = ["VP of Operations", "Head of Finance", "Chief Technology Officer", "Operations manager", "Procurement lead", "Director of IT",
	"Chief Operating Officer", "Office manager", "Head of People", "Controller", "Product manager", "Founder and CEO"]
const products = ["platform rollout", "annual renewal", "pilot", "expansion", "analytics add-on", "multi-site license", "team plan",
	"enterprise agreement", "onboarding package", "support upgrade"]
const lostReasons = ["Went with another vendor", "No budget this year", "Timing: revisit next quarter", "Building it in-house", "Went quiet after the proposal"]
const nextSteps = [
	"Send the revised proposal", "Book the security review", "Call to confirm budget", "Demo for the finance team", "Get the order form signed",
	"Share the rollout plan", "Intro to their IT lead", "Follow up on pricing questions", "Schedule the kickoff", "Send the case study",
]

/** A fixed pseudo-random number in [0, 1) for `n`: the same every load. */
const unit = (n: number) => {
	const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453
	return x - Math.floor(x)
}
const pick = <A>(list: ReadonlyArray<A>, n: number) => list[Math.floor(unit(n) * list.length) % list.length]!
const slug = (name: string) => name.toLowerCase().replace(/&/gu, "and").replace(/[^a-z0-9]+/gu, "").slice(0, 32)
const short = (name: string) => name.split(/\s+/u)[0]!.replace(/&$/u, "")
const owners = ["jordan", "priya", "marcus", "sofia", "jordan", "priya", "marcus"]

/** The sample, moved to `time`. */
export const seedState = (time: SampleTime): CrmState => {
	const day = (n: number) => time.day(addDays(today, n))
	const at = (n: number, hour = 10, minute = 0) => time.instant(`${addDays(today, n)}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00.000Z`)

	const companies: Array<Company> = companyNames.map((name, i) => {
		const known = i % 9 !== 4
		const employees = known ? Math.round((20 + unit(i + 1) * 1800) / 10) * 10 : null
		return {
			id: `co${i + 1}`,
			name,
			domain: `${slug(name)}.example`,
			industry: industries[i % industries.length]!,
			employees,
			location: known ? pick(places, i + 7) : null,
			revenue: employees === null ? null : Math.round(employees * (90 + unit(i + 3) * 160)) * 1000,
			founded: known ? 1968 + Math.floor(unit(i + 11) * 52) : null,
			owner: owners[i % owners.length]!,
			about: `${name} is a ${industries[i % industries.length]!.toLowerCase()} business${known ? ` based in ${pick(places, i + 7)}` : ""}.`,
		}
	})

	const people: Array<Person> = Array.from({ length: 80 }, (_, i) => {
		const company = companies[i % companies.length]!
		// the second pass through the names steps one along, so no company has two people of one first name
		const first = firstNames[(i + Math.floor(i / firstNames.length)) % firstNames.length]!
		const last = lastNames[(i * 7 + Math.floor(i / lastNames.length) * 3) % lastNames.length]!
		return {
			id: `p${i + 1}`,
			name: `${first} ${last}`,
			title: titles[(i * 5) % titles.length]!,
			email: `${first.toLowerCase().normalize("NFD").replace(/[^a-z]/gu, "")}.${last.toLowerCase().normalize("NFD").replace(/[^a-z]/gu, "")}@${company.domain}`,
			phone: i % 4 === 3 ? null : `+1 (555) ${String(200 + ((i * 37) % 700)).padStart(3, "0")}-${String(1000 + ((i * 271) % 9000)).slice(0, 4)}`,
			company: i % 23 === 22 ? null : company.id,
			owner: company.owner,
			lastTouch: null,
		}
	})
	const peopleAt = (company: string) => people.filter((p) => p.company === company)

	const stageFor = (i: number): Stage => (i < 10 ? "lead" : i < 19 ? "qualified" : i < 28 ? "proposal" : i < 35 ? "negotiation" : i < 49 ? "won" : "lost")
	const sourceFor = (i: number): Source => (["inbound", "outbound", "referral", "inbound", "partner", "expansion"] as const)[i % 6]!
	const deals: Array<Deal> = Array.from({ length: 60 }, (_, i) => {
		const company = companies[(i * 3) % companies.length]!
		const stage = stageFor(i)
		const open = stage !== "won" && stage !== "lost"
		const amount = stage === "lead" && i % 4 === 0 ? null : Math.round((6000 + unit(i + 21) ** 1.6 * 170000) / 500) * 500
		// open deals close ahead (a few slipped past their date); closed ones closed over the last ten months
		const closeIn = open ? (i % 11 === 5 ? -(3 + (i % 6)) : 4 + Math.floor(unit(i + 31) * 85)) : i < 38 ? -(1 + (i - 35) * 4) : -(2 + ((i * 23) % 300))
		const cycle = 18 + Math.floor(unit(i + 41) * 95)
		const createdIn = open ? -(6 + Math.floor(unit(i + 51) * 140)) : closeIn - cycle
		const contacts = peopleAt(company.id).slice(0, 1 + (i % 2)).map((p) => p.id)
		const stepDue = i % 7 === 3 ? -2 : i % 5 === 0 ? 0 : i % 4 === 1 ? 0 : 1 + (i % 9)
		return {
			id: `d${i + 1}`,
			name: `${short(company.name)} ${pick(products, i + 61)}`,
			company: company.id,
			contacts,
			owner: owners[(i * 2) % owners.length]!,
			stage,
			amount,
			closeDate: day(closeIn),
			createdAt: at(createdIn, 9 + (i % 7)),
			closedAt: open ? null : at(closeIn, 16),
			source: sourceFor(i),
			// a few open deals have no next step: the board flags them
			nextStep: open && i % 8 !== 6 ? { text: pick(nextSteps, i + 71), due: day(stepDue) } : null,
			lostReason: stage === "lost" ? pick(lostReasons, i) : null,
		}
	})

	const touches: Array<Touch> = []
	let n = 0
	const touch = (entry: Omit<Touch, "id">) => touches.push({ id: `t${++n}`, ...entry })
	deals.forEach((deal, i) => {
		const company = companies.find((c) => c.id === deal.company)!
		const contact = people.find((p) => p.id === deal.contacts[0])
		const created = Math.round((Date.parse(deal.createdAt) - Date.parse(at(0, 0))) / 86_400_000)
		const end = deal.closedAt === null ? 0 : Math.round((Date.parse(deal.closedAt) - Date.parse(at(0, 0))) / 86_400_000)
		const span = Math.max(1, end - created)
		const base = { deal: deal.id, company: company.id, people: deal.contacts, actor: deal.owner }
		const who = contact?.name.split(" ")[0] ?? "the team"
		touch({ ...base, kind: "note", at: at(created, 9), subject: "Deal created", body: `${deal.source === "inbound" ? "Came in through the website form." : deal.source === "referral" ? "Referred by an existing customer." : deal.source === "partner" ? "Introduced by a partner." : deal.source === "expansion" ? "Existing customer asking about more seats." : "Cold outreach that turned into a call."} ${company.name} wants to move off spreadsheets.` })
		touch({ ...base, kind: "email", direction: "out", at: at(created + Math.ceil(span * 0.15), 14, 20), subject: `Next steps for ${company.name}`, body: `Hi ${who},\n\nThanks for the time today. As promised, here's a short summary and the pricing sheet. Happy to walk your team through it whenever suits.\n\nBest,\n${team.find((t) => t.id === deal.owner)?.name.split(" ")[0] ?? ""}` })
		if (contact !== undefined) {
			touch({ ...base, kind: "email", direction: "in", at: at(created + Math.ceil(span * 0.3), 8, 5), subject: `Re: Next steps for ${company.name}`, body: `Thanks. A couple of questions from our finance lead: is annual billing required, and can we start with ${10 + (i % 5) * 10} seats and add more later?\n\n${contact.name}\n${contact.title}, ${company.name}` })
		}
		touch({ ...base, kind: "call", minutes: 15 + (i % 4) * 10, at: at(created + Math.ceil(span * 0.45), 15, 30), subject: `Call with ${who}`, body: "Walked through rollout. They need single sign-on and a data export before legal signs off." })
		const path: ReadonlyArray<Stage> = ["lead", "qualified", "proposal", "negotiation"]
		const reached = deal.stage === "won" || deal.stage === "lost" ? 4 : path.indexOf(deal.stage)
		for (let s = 1; s <= Math.min(reached, 3); s++) {
			touch({ ...base, kind: "stage", at: at(created + Math.ceil((span * s) / 5), 11, 0), subject: "Stage changed", body: "", from: path[s - 1]!, to: path[s]! })
		}
		if (reached >= 2) touch({ ...base, kind: "meeting", minutes: 45, at: at(created + Math.ceil(span * 0.6), 17, 0), subject: `Demo for ${company.name}`, body: `Demo with ${who} and two people from their operations team. Strong interest in reporting; asked for a trial workspace.` })
		if (deal.stage === "won" || deal.stage === "lost") {
			touch({ ...base, kind: "stage", at: deal.closedAt!, subject: "Stage changed", body: deal.lostReason ?? "", from: "negotiation", to: deal.stage })
		}
		if (i % 3 === 0 && deal.closedAt === null) {
			touch({ ...base, kind: "email", direction: "in", at: at(-(i % 4), 7 + (i % 5), 40), subject: `${i % 2 === 0 ? "Security questionnaire" : "Quick question on the order form"}`, body: i % 2 === 0
				? `Hi,\n\nOur IT team sent over the attached questionnaire. Could you fill in sections 3 and 4 by Friday?\n\nThanks,\n${contact?.name ?? "The team"}`
				: `Hi,\n\nLegal asked whether the order form can reference our standard data processing terms instead of yours. Is that possible?\n\n${contact?.name ?? "The team"}` })
		}
	})
	const lastTouchOf = (person: string) => touches.filter((t) => t.people.includes(person) && t.kind !== "stage").reduce<string | null>((m, t) => (m === null || t.at > m ? t.at : m), null)
	const withTouches = people.map((p) => ({ ...p, lastTouch: lastTouchOf(p.id) }))

	const tasks: Array<Task> = deals.flatMap((deal, i): ReadonlyArray<Task> => deal.nextStep === null || deal.nextStep.due === null ? [] : [{
		id: `task${i + 1}`, title: deal.nextStep.text, due: deal.nextStep.due, done: false, owner: deal.owner, deal: deal.id, person: deal.contacts[0] ?? null,
	}])
	tasks.push(
		{ id: "task-a", title: "Update the forecast for Monday's pipeline review", due: day(0), done: false, owner: "jordan", deal: null, person: null },
		{ id: "task-b", title: "Send a thank-you note after the onsite", due: day(-1), done: true, owner: "jordan", deal: deals[30]!.id, person: deals[30]!.contacts[0] ?? null },
		{ id: "task-c", title: "Check in on the pilot's first week", due: day(2), done: false, owner: "jordan", deal: deals[12]!.id, person: deals[12]!.contacts[0] ?? null },
	)

	return { companies, people: withTouches, deals, touches: touches.sort((a, b) => b.at.localeCompare(a.at)), tasks, views: startingViews() }
}

/** A new workspace: nothing yet. */
export const emptyState = (): CrmState => ({ companies: [], people: [], deals: [], touches: [], tasks: [], views: startingViews() })

/** The stress case: the sample plus a thousand more deals, extreme names and huge numbers. */
export const worstState = (time: SampleTime): CrmState => {
	const base = seedState(time)
	const longCompany: Company = {
		id: "co-long", name: "Consolidated Intercontinental Freight Forwarding & Logistics Holdings (North America) Limited",
		domain: "consolidated-intercontinental-freight-forwarding-and-logistics-holdings.example", industry: "Logistics", employees: 184_000,
		location: "Santiago de Compostela, Spain", revenue: 48_250_000_000, founded: 1898, owner: "marcus", about: "",
	}
	const extra: ReadonlyArray<Company> = [longCompany, { ...longCompany, id: "co-cjk", name: "王秀英贸易有限公司", domain: "wang.example", employees: 12, revenue: null }, { ...longCompany, id: "co-a", name: "Q", domain: "q.example", location: null, employees: null, revenue: null, founded: null }]
	const people: ReadonlyArray<Person> = [
		{ id: "p-long", name: "Maximiliana Oyelaran-Featherstonehaugh", title: "Senior Director of North American Freight Operations and Partner Logistics", email: "maximiliana.oyelaran-featherstonehaugh@consolidated-intercontinental-freight-forwarding-and-logistics-holdings.example", phone: "+1 (555) 010-0199", company: "co-long", owner: "marcus", lastTouch: null },
		{ id: "p-cjk", name: "王秀英", title: "总经理", email: "wang@wang.example", phone: null, company: "co-cjk", owner: "priya", lastTouch: null },
		{ id: "p-emoji", name: "Zoë Ångström-Øverli 🌿", title: "", email: "zoe@q.example", phone: null, company: "co-a", owner: "sofia", lastTouch: null },
	]
	const stagesCycle: ReadonlyArray<Stage> = ["lead", "qualified", "proposal", "negotiation", "won", "lost"]
	const bulk: ReadonlyArray<Deal> = Array.from({ length: 1000 }, (_, i) => {
		const company = i % 50 === 0 ? longCompany : base.companies[i % base.companies.length]!
		const stage = stagesCycle[i % 6]!
		return {
			id: `w${i + 1}`,
			name: i % 50 === 0 ? `${company.name} global multi-year enterprise agreement with phased regional rollout` : `${short(company.name)} ${pick(products, i)} #${i + 1}`,
			company: company.id, contacts: i % 50 === 0 ? ["p-long"] : [], owner: owners[i % owners.length]!, stage,
			amount: i === 0 ? 12_500_000 : i % 13 === 0 ? null : 1000 + (i % 97) * 1500,
			closeDate: time.day(addDays(today, (i % 120) - 30)), createdAt: time.instant(`${addDays(today, -60 - (i % 200))}T10:00:00.000Z`),
			closedAt: stage === "won" || stage === "lost" ? time.instant(`${addDays(today, -(i % 300))}T16:00:00.000Z`) : null,
			source: "outbound", nextStep: i % 3 === 0 ? null : { text: i % 50 === 0 ? "Coordinate procurement, legal, security and regional leads across nine countries before the steering committee meets" : "Follow up", due: time.day(addDays(today, (i % 9) - 3)) },
			lostReason: stage === "lost" ? "No budget this year" : null,
		}
	})
	return { ...base, companies: [...extra, ...base.companies], people: [...people, ...base.people], deals: [...base.deals, ...bulk] }
}
