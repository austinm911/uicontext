import { addDays, isoInstant, wallTime, weekdayOf, zonedInstant } from "../../../dates/DateMath.ts"
import { timeZone } from "../../shared/clock.ts"

// How the mail client writes times, sizes and names. One place, so the list, the reader and the
// toasts read the same.

const locale = "en-US"

/** The reader's calendar date for an ISO time. */
export const localDay = (iso: string) =>
	new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso)).slice(0, 10)

const daysApart = (a: string, b: string) => Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86_400_000)

/** "2:40 PM" in the reader's zone. */
export const clockTime = (iso: string) => new Date(iso).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit", timeZone })

/**
 * A list row's time: today's time, then the weekday for the past week, then the date ("Nov 3"),
 * with the year once it isn't this one.
 */
export const listTime = (iso: string, now: string) => {
	const day = localDay(iso)
	const today = localDay(now)
	if (day === today) return clockTime(iso)
	const back = daysApart(today, day)
	if (back > 0 && back < 7) return new Date(iso).toLocaleDateString(locale, { weekday: "short", timeZone })
	return new Date(iso).toLocaleDateString(locale, { month: "short", day: "numeric", ...(day.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }), timeZone })
}

/** "Mon, Nov 30, 2:40 PM": a message's full time, for its header. */
export const fullTime = (iso: string, now: string) => {
	const sameYear = localDay(iso).slice(0, 4) === localDay(now).slice(0, 4)
	return new Date(iso).toLocaleString(locale, { weekday: "short", month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }), hour: "numeric", minute: "2-digit", timeZone })
}

/** "Tomorrow, 8:00 AM", "Thu, 8:00 AM", "Dec 14, 8:00 AM": when something happens later. */
export const laterTime = (iso: string, now: string) => {
	const ahead = daysApart(localDay(iso), localDay(now))
	const time = clockTime(iso)
	if (ahead === 0) return `Today, ${time}`
	if (ahead === 1) return `Tomorrow, ${time}`
	if (ahead > 1 && ahead < 7) return `${new Date(iso).toLocaleDateString(locale, { weekday: "short", timeZone })}, ${time}`
	return `${new Date(iso).toLocaleDateString(locale, { month: "short", day: "numeric", timeZone })}, ${time}`
}

/** "Thu, Dec 3 · 1:30 – 2:30 PM": an event's span. */
export const eventSpan = (start: string, end: string) => {
	const day = new Date(start).toLocaleDateString(locale, { weekday: "short", month: "short", day: "numeric", timeZone })
	const range = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone }).formatRange(new Date(start), new Date(end))
	return `${day} · ${range}`
}

const sizes = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 })
/** "820 KB", "6.3 MB" */
export const bytes = (n: number) => (n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${sizes.format(n / 1024 / 1024)} MB`)

/** "Statement-of-wo….pdf": a file name cut in the middle, so its end and extension stay. */
export const middle = (name: string, max = 28) => {
	if (name.length <= max) return name
	const dot = name.lastIndexOf(".")
	const tail = dot > 0 && name.length - dot <= 6 ? name.slice(dot - 4) : name.slice(-8)
	return `${name.slice(0, max - tail.length - 1)}…${tail}`
}

/** When a snooze or a scheduled send can be set for, from now: later today, tomorrow, the weekend, next week. */
export const laterPresets = (now: string): ReadonlyArray<{ readonly id: string; readonly label: string; readonly at: string }> => {
	const today = localDay(now)
	const at = (day: string, time: string) => isoInstant(zonedInstant(day, time, timeZone).epochMillis)
	const hour = Number(wallTime(Date.parse(now), timeZone).time.slice(0, 2))
	const weekday = weekdayOf(today)
	const saturday = addDays(today, ((6 - weekday + 7) % 7) || 7)
	const monday = addDays(today, ((1 - weekday + 7) % 7) || 7)
	const presets = [
		...(hour < 17 ? [{ id: "later", label: "Later today", at: at(today, `${String(Math.min(hour + 3, 18)).padStart(2, "0")}:00`) }] : []),
		{ id: "tomorrow", label: "Tomorrow", at: at(addDays(today, 1), "08:00") },
		...(weekday >= 1 && weekday <= 4 ? [{ id: "weekend", label: "This weekend", at: at(saturday, "08:00") }] : []),
		{ id: "next-week", label: "Next week", at: at(monday, "08:00") },
	]
	return presets.filter((p) => p.at > now)
}
