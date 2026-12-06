import type { Guest, ScheduleEvent } from "../../../../src/schedule/Events.ts"
import { germanLabel, longEmail, longTitle, longUrl } from "../_shared/worst-case.ts"
import { zone } from "../_shared/schedule.ts"

// A week of the worst realistic events, in New York around the shared "now" (Tuesday, December 8,
// 2026): a long title in fifteen minutes, no title, five minutes, six calls at once, eight all-day
// events on one day, a trip from November to January, a deploy past midnight, Chinese, Arabic and
// emoji, a location with nowhere to break, and an event with 40 guests.

const at = (day: string, time: string) => new Date(`${day}T${time}:00-05:00`).toISOString()

const names = ["Aleksandra Wiśniewska-Kowalczyk", "Christopher Alexander Montgomery III", "J", "🦊 Fox", "王秀英", "Đặng Thị Ngọc Hân", "محمد عبد الرحمن الهاشمي", "Konstantin Oberhauser-Wettstein"]

export const worstGuests: ReadonlyArray<Guest> = Array.from({ length: 40 }, (_, i) => ({
	id: `g${i}`,
	name: names[i] ?? `Guest ${i + 1}`,
	...(i === 1 ? { email: longEmail } : i < names.length ? {} : { email: `guest${i + 1}@example.com` }),
	response: (["accepted", "declined", "tentative", "pending"] as const)[i % 4],
	...(i === 0 ? { organizer: true } : {}),
}))

const colors = ["blue", "green", "orange", "purple", "indigo", "red"] as const

export const worstEvents: ReadonlyArray<ScheduleEvent> = [
	{
		id: "long",
		title: longTitle,
		start: at("2026-12-08", "09:00"),
		end: at("2026-12-08", "09:15"),
		timeZone: zone,
		color: "red",
		location: longUrl,
		video: longUrl,
		description: `${germanLabel}. Notes and the recording: ${longUrl}`,
		guests: worstGuests,
		repeat: { freq: "weekly", interval: 2, byDay: [1, 2, 3, 4, 5], until: "2099-12-31" },
	},
	{ id: "untitled", title: "", start: at("2026-12-08", "09:15"), end: at("2026-12-08", "10:00"), timeZone: zone },
	{ id: "five", title: "x", start: at("2026-12-08", "10:00"), end: at("2026-12-08", "10:05"), timeZone: zone, color: "yellow" },
	...Array.from({ length: 6 }, (_, i): ScheduleEvent => ({
		id: `clash-${i}`,
		title: ["顧客の請求書でPDFの会社名が切れる問題", "مراجعة العقد مع الفريق القانوني", "🔥🔥🔥", germanLabel, "Call", "Interview: Christopher Alexander Montgomery III"][i]!,
		start: at("2026-12-08", "13:00"),
		end: at("2026-12-08", i % 2 === 0 ? "14:30" : "13:30"),
		timeZone: zone,
		color: colors[i % colors.length]!,
		...(i === 1 ? { locked: "Owned by Christopher Alexander Montgomery III" } : {}),
		...(i === 2 ? { free: true } : {}),
	})),
	...Array.from({ length: 8 }, (_, i): ScheduleEvent => ({
		id: `allday-${i}`,
		title: i === 0 ? longTitle : i === 1 ? "王秀英休假" : i === 2 ? "عطلة رسمية" : `Out of office ${i + 1}`,
		start: "2026-12-09",
		end: "2026-12-09",
		allDay: true,
		timeZone: zone,
		color: colors[i % colors.length]!,
	})),
	{ id: "trip", title: "Northwind Industries Holdings site visit and year-end audit", start: "2026-11-20", end: "2027-01-15", allDay: true, timeZone: zone, color: "gray" },
	{ id: "deploy", title: "Database migration", start: at("2026-12-10", "22:30"), end: at("2026-12-12", "03:00"), timeZone: zone, color: "red" },
]
