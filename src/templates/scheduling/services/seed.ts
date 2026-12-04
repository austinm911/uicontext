import { addDays, isoInstant, startOfWeek, zonedInstant } from "../../../dates/DateMath.ts"
import type { Availability, HoursRange } from "../../../schedule/Availability.ts"
import type { ScheduleEvent } from "../../../schedule/Events.ts"
import type { Booking, EventTypeRecord, Person } from "../domain/Scheduling.ts"

// The sample team, written against the week the app opens in: each event is a clock time in its
// owner's zone on a day of this week, so the calendar always shows a full, current week. Esther runs
// product in New York; her team is in London, Berlin, Tokyo and San Francisco, which is what makes
// "find a time" interesting.

export interface SchedulingState {
	readonly people: ReadonlyArray<Person>
	readonly events: ReadonlyArray<ScheduleEvent>
	readonly availability: Readonly<Record<string, Availability>>
	readonly types: ReadonlyArray<EventTypeRecord>
	readonly bookings: ReadonlyArray<Booking>
}

export const people: ReadonlyArray<Person> = [
	{ id: "esther", name: "Esther Mwangi", email: "esther@northwind.example", title: "Head of product", timeZone: "America/New_York", color: "purple" },
	{ id: "priya", name: "Priya Nambiar", email: "priya@northwind.example", title: "Engineering manager", timeZone: "Europe/London", color: "blue" },
	{ id: "sofia", name: "Sofía Herrera", email: "sofia@northwind.example", title: "Designer", timeZone: "Europe/Berlin", color: "green" },
	{ id: "kenji", name: "Kenji Ito", email: "kenji@northwind.example", title: "Backend engineer", timeZone: "Asia/Tokyo", color: "orange" },
	{ id: "diego", name: "Diego Fuentes", email: "diego@northwind.example", title: "Sales lead", timeZone: "America/Los_Angeles", color: "indigo" },
]

const range = (from: string, to: string): HoursRange => {
	const m = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
	return { start: m(from), end: m(to) }
}
const weekdays = (...ranges: ReadonlyArray<HoursRange>) => [[], ranges, ranges, ranges, ranges, ranges, []]

const guest = (p: Person, response: "accepted" | "tentative" | "declined" | "pending" = "accepted", organizer = false) =>
	({ id: p.id, name: p.name, email: p.email, response, ...(organizer ? { organizer } : {}) })
const byId = (id: string) => people.find((p) => p.id === id)!

/** The sample, around `today` (the reader's date). */
export const seedState = (today: string): SchedulingState => {
	const monday = startOfWeek(today, 1)
	const at = (person: string, day: number, time: string) => isoInstant(zonedInstant(addDays(monday, day), time, byId(person).timeZone).epochMillis)
	const event = (id: string, person: string, title: string, day: number, from: string, to: string, extra: Partial<ScheduleEvent> = {}): ScheduleEvent => ({
		id, title, calendar: person, timeZone: byId(person).timeZone, color: byId(person).color,
		start: at(person, day, from), end: at(person, to < from ? day + 1 : day, to), ...extra,
	})
	const [esther, priya, sofia, kenji, diego] = people.map((p) => p.id) as [string, string, string, string, string]
	const team = people.map((p) => guest(p, p.id === "kenji" ? "tentative" : "accepted", p.id === "esther"))
	const events: ReadonlyArray<ScheduleEvent> = [
		event("standup", esther, "Stand-up", -14, "09:30", "09:45", { repeat: { freq: "weekly", byDay: [1, 2, 3, 4, 5] }, color: "green", video: "https://meet.example.com/northwind-standup", guests: team, description: "Yesterday, today, blockers. Two minutes each." }),
		event("review", esther, "Design review: onboarding", 0, "10:00", "11:00", { location: "Room 4", guests: [guest(byId(esther), "accepted", true), guest(byId(sofia)), guest(byId(priya), "tentative")] }),
		event("planning", esther, "Roadmap planning", 1, "10:00", "11:30", { location: "Main room", color: "blue" }),
		event("vendor", esther, "Vendor call", 1, "10:30", "11:00", { color: "orange", video: "https://meet.example.com/vendor-acme" }),
		event("one-on-one", esther, "1:1 Esther / Priya", -6, "13:00", "13:30", { repeat: { freq: "weekly" }, color: "yellow", guests: [guest(byId(esther), "accepted", true), guest(byId(priya))] }),
		event("lunch", esther, "Team lunch", 2, "12:00", "13:00", { free: true, color: "green", location: "Luigi's, 41 Bond St" }),
		event("focus", esther, "Focus time", 2, "14:00", "16:30", { color: "gray" }),
		event("migration", esther, "Database migration", 3, "22:30", "01:00", { color: "red", description: "The app is read-only from 22:30 until the migration ends." }),
		event("qbr", esther, "Quarterly business review with the Northwind procurement and legal teams (contract renewal)", 4, "14:00", "15:30", { color: "blue", location: "Northwind HQ, 4th floor" }),
		{ id: "offsite", title: "Product offsite", calendar: esther, timeZone: byId(esther).timeZone, color: "purple", allDay: true, start: addDays(monday, 3), end: addDays(monday, 4) },
		event("hiring", priya, "Hiring sync", 0, "09:00", "10:00", { guests: [guest(byId(priya), "accepted", true), guest(byId(kenji))] }),
		event("customer", priya, "Customer call: Lumen Bank", 1, "15:00", "16:00", { video: "https://meet.example.com/lumen" }),
		event("workshop", priya, "Architecture workshop", 2, "09:00", "12:00", { location: "London office" }),
		event("retro", priya, "Sprint retro", 4, "15:00", "15:45", { locked: "Owned by Priya", guests: team }),
		event("crit", sofia, "Design crit", 0, "14:00", "15:00"),
		event("research", sofia, "User interviews", 2, "16:00", "18:00", { location: "Berlin studio" }),
		{ id: "sofia-out", title: "Sofía out", calendar: sofia, timeZone: byId(sofia).timeZone, color: "gray", allDay: true, start: addDays(monday, 4), end: addDays(monday, 4) },
		event("oncall", kenji, "On call handover", 1, "10:00", "10:30", { repeat: { freq: "weekly", byDay: [2, 5] } }),
		event("perf", kenji, "Query performance deep dive", 2, "09:00", "11:00"),
		event("pipeline", diego, "Pipeline review", 0, "11:00", "12:00"),
		event("demo-acme", diego, "Demo: Acme Freight", 3, "09:00", "10:00", { video: "https://meet.example.com/acme" }),
		// two bookings from Esther's page
		event("booking-b1", esther, "Intro call with Sam Delgado", 2, "15:00", "15:30", { color: "indigo", video: "https://meet.example.com/esther", guests: [guest(byId(esther), "accepted", true), { id: "sam", name: "Sam Delgado", email: "sam@delgado.example", response: "accepted" }] }),
		event("booking-b2", esther, "Product demo with Ana Costa", 7, "11:00", "11:45", { color: "indigo", video: "https://meet.example.com/esther", guests: [guest(byId(esther), "accepted", true), { id: "ana", name: "Ana Costa", email: "ana@costa.example", response: "accepted" }] }),
	]
	const availability: Record<string, Availability> = Object.fromEntries(people.map((p) => [p.id, {
		timeZone: p.timeZone,
		weekly: p.id === esther
			? [[], [range("09:00", "12:00"), range("13:00", "17:00")], [range("09:00", "12:00"), range("13:00", "17:00")], [range("09:00", "12:00"), range("13:00", "17:00")], [range("09:00", "12:00"), range("13:00", "17:00")], [range("09:00", "13:00")], []]
			: weekdays(range(p.id === kenji ? "10:00" : "09:00", p.id === kenji ? "19:00" : "17:30")),
		overrides: p.id === esther ? [{ date: addDays(monday, 10), ranges: [] }, { date: addDays(monday, 15), ranges: [range("10:00", "14:00")] }] : [],
		bufferBefore: 0,
		bufferAfter: p.id === esther ? 10 : 0,
		minimumNotice: 240,
		horizonDays: 60,
	} satisfies Availability]))
	const types: ReadonlyArray<EventTypeRecord> = [
		{ id: "intro", slug: "intro", host: esther, title: "Intro call", durations: [30, 15], location: "Video call", color: "indigo", active: true,
			description: "A first conversation about what you're building and whether Northwind fits. Bring questions." },
		{ id: "demo", slug: "demo", host: esther, title: "Product demo", durations: [45], location: "Video call", color: "blue", active: true, step: 30,
			description: "A walk through the product with your team's own workflows." },
		{ id: "office-hours", slug: "office-hours", host: esther, title: "Office hours", durations: [30, 60], location: "Room 4, 220 Kent Ave, Brooklyn", color: "green", active: false },
		{ id: "interview", slug: "interview", host: priya, title: "Engineering interview", durations: [60], location: "Video call", color: "orange", active: true },
	]
	const bookings: ReadonlyArray<Booking> = [
		{ id: "b1", type: "intro", host: esther, start: at(esther, 2, "15:00"), end: at(esther, 2, "15:30"), timeZone: "Europe/Lisbon", event: "booking-b1", status: "confirmed", sequence: 0,
			details: { name: "Sam Delgado", email: "sam@delgado.example", notes: "Evaluating tools for a 40-person team.", guests: [] } },
		{ id: "b2", type: "demo", host: esther, start: at(esther, 7, "11:00"), end: at(esther, 7, "11:45"), timeZone: "America/Sao_Paulo", event: "booking-b2", status: "confirmed", sequence: 0,
			details: { name: "Ana Costa", email: "ana@costa.example", notes: "", guests: ["joao@costa.example"] } },
	]
	return { people, events, availability, types, bookings }
}

/** The stress case: thirty events in one day, titles that need three lines, a night that runs past midnight, and long names. */
export const worstState = (today: string): SchedulingState => {
	const base = seedState(today)
	const zone = byId("esther").timeZone
	const at = (minutes: number, day = today) => isoInstant(zonedInstant(addDays(day, Math.floor(minutes / 1440)), `${String(Math.floor((minutes % 1440) / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`, zone).epochMillis)
	const colors = ["blue", "green", "orange", "purple", "indigo", "red"] as const
	const busy: ReadonlyArray<ScheduleEvent> = Array.from({ length: 30 }, (_, i) => ({
		id: `crowd-${i}`,
		title: i % 6 === 0 ? "Escalation: invoice totals don't match the exported ledger for Wiśniewska-Kowalczyk Holdings (EMEA)" : i % 5 === 0 ? "王秀英 · 季度规划" : `Customer call ${i + 1}`,
		calendar: "esther", timeZone: zone, color: colors[i % colors.length],
		start: at(8 * 60 + Math.floor(i / 3) * 40 + (i % 3) * 10), end: at(8 * 60 + Math.floor(i / 3) * 40 + (i % 3) * 10 + (i % 4 === 0 ? 120 : 30)),
	}))
	const late: ScheduleEvent = { id: "late", title: "Overnight data backfill", calendar: "esther", timeZone: zone, color: "red", start: at(23 * 60), end: at(24 * 60 + 150) }
	return {
		...base,
		people: base.people.map((p) => (p.id === "sofia" ? { ...p, name: "Aleksandra Wiśniewska-Kowalczyk", email: "aleksandra.wisniewska-kowalczyk@northwind-industries-holdings.example" } : p)),
		events: [...base.events, ...busy, late],
	}
}

/** No events, no booking pages: a team on its first day. */
export const emptyState = (): SchedulingState => ({
	people: people.slice(0, 1),
	events: [],
	availability: { esther: { timeZone: "America/New_York", weekly: weekdays(range("09:00", "17:00")), overrides: [], bufferBefore: 0, bufferAfter: 0, minimumNotice: 240, horizonDays: 60 } },
	types: [],
	bookings: [],
})
