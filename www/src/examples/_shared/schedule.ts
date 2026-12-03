import type { Availability } from "../../../../src/schedule/Availability.ts"
import type { ScheduleEvent } from "../../../../src/schedule/Events.ts"

// A product team's week in New York, written against a fixed "now" so every page reads the same:
// Tuesday, December 8, 2026, 10:20 AM. It has a daily stand-up, a clash on Tuesday morning, a deploy
// that runs past midnight, an offsite over two days, and a title that needs three lines.

export const zone = "America/New_York"
export const now = "2026-12-08T15:20:00.000Z"
export const today = "2026-12-08"

export const team = [
	{ id: "maya", name: "Maya Okafor", email: "maya@northwind.example" },
	{ id: "priya", name: "Priya Raman", email: "priya@northwind.example" },
	{ id: "kenji", name: "Kenji Watanabe", email: "kenji@northwind.example" },
	{ id: "sofia", name: "Sofía Herrera", email: "sofia@northwind.example" },
] as const

const at = (day: string, time: string) => new Date(`${day}T${time}:00-05:00`).toISOString()

export const teamEvents: ReadonlyArray<ScheduleEvent> = [
	{ id: "standup", title: "Stand-up", start: at("2026-12-07", "09:30"), end: at("2026-12-07", "09:45"), timeZone: zone, color: "green", repeat: { freq: "weekly", byDay: [1, 2, 3, 4, 5] }, video: "https://meet.example.com/standup" },
	{ id: "review", title: "Design review: onboarding", start: at("2026-12-07", "10:00"), end: at("2026-12-07", "11:00"), timeZone: zone, color: "purple", location: "Room 4", guests: [{ id: "maya", name: "Maya Okafor", organizer: true, response: "accepted" }, { id: "priya", name: "Priya Raman", response: "accepted" }, { id: "kenji", name: "Kenji Watanabe", response: "tentative" }] },
	{ id: "kenji-out", title: "Kenji out", start: "2026-12-07", end: "2026-12-07", allDay: true, timeZone: zone, color: "gray" },
	{ id: "planning", title: "Roadmap planning", start: at("2026-12-08", "10:00"), end: at("2026-12-08", "11:30"), timeZone: zone, color: "blue", location: "Main room" },
	{ id: "vendor", title: "Vendor call", start: at("2026-12-08", "10:30"), end: at("2026-12-08", "11:00"), timeZone: zone, color: "orange", video: "https://meet.example.com/vendor" },
	{ id: "interview", title: "Interview: backend engineer", start: at("2026-12-08", "11:00"), end: at("2026-12-08", "12:00"), timeZone: zone, color: "indigo" },
	{ id: "one-on-one", title: "1:1 Maya / Priya", start: at("2026-12-08", "13:00"), end: at("2026-12-08", "13:30"), timeZone: zone, color: "yellow", repeat: { freq: "weekly" } },
	{ id: "lunch", title: "Team lunch", start: at("2026-12-09", "12:00"), end: at("2026-12-09", "13:00"), timeZone: zone, color: "green", free: true, location: "Luigi's" },
	{ id: "focus", title: "Focus time", start: at("2026-12-09", "14:00"), end: at("2026-12-09", "17:00"), timeZone: zone, color: "gray" },
	{ id: "deploy", title: "Database migration", start: at("2026-12-10", "22:30"), end: at("2026-12-11", "01:00"), timeZone: zone, color: "red", description: "Read-only mode from 22:30." },
	{ id: "offsite", title: "Offsite", start: "2026-12-10", end: "2026-12-11", allDay: true, timeZone: zone, color: "purple" },
	{ id: "qbr", title: "Quarterly business review with the Northwind procurement and legal teams (contract renewal)", start: at("2026-12-11", "14:00"), end: at("2026-12-11", "15:30"), timeZone: zone, color: "blue", location: "Northwind HQ, 4th floor" },
	{ id: "retro", title: "Sprint retro", start: at("2026-12-11", "16:00"), end: at("2026-12-11", "16:45"), timeZone: zone, color: "indigo", locked: "Owned by Sofía" },
]

/** Thirty events on one day, back to back and on top of each other: the most a day should hold. */
export const busyDay: ReadonlyArray<ScheduleEvent> = Array.from({ length: 30 }, (_, i) => {
	const start = 8 * 60 + Math.floor(i / 3) * 45 + (i % 3) * 15
	const hh = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`
	return {
		id: `busy-${i}`,
		title: i % 7 === 0 ? "Customer escalation: invoice totals don't match the exported ledger" : `Call ${i + 1}`,
		start: at("2026-12-08", hh(start)),
		end: at("2026-12-08", hh(start + (i % 4 === 0 ? 90 : 30))),
		timeZone: zone,
		color: (["blue", "green", "orange", "purple", "indigo"] as const)[i % 5],
	}
})

/** Weekdays 9 to 5 with lunch off, and Friday afternoons free. */
export const hours: Availability = {
	timeZone: zone,
	weekly: [[], [{ start: 540, end: 720 }, { start: 780, end: 1020 }], [{ start: 540, end: 720 }, { start: 780, end: 1020 }], [{ start: 540, end: 720 }, { start: 780, end: 1020 }], [{ start: 540, end: 720 }, { start: 780, end: 1020 }], [{ start: 540, end: 780 }], []],
	overrides: [{ date: "2026-12-24", ranges: [] }, { date: "2026-12-31", ranges: [{ start: 540, end: 720 }] }],
	bufferBefore: 0,
	bufferAfter: 10,
	minimumNotice: 240,
	horizonDays: 60,
}
