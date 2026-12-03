import { timeZone } from "../../shared/clock.ts"

// How the helpdesk writes money, durations, dates and counts. One place, so every screen reads the same.

const locale = "en-US"
const whole = new Intl.NumberFormat(locale, { style: "currency", currency: "USD", maximumFractionDigits: 0 })
const plural = new Intl.PluralRules(locale)

/** "$21,480" */
export const money = (n: number) => whole.format(n)
/** "1 ticket", "3 tickets", "1,284 tickets" */
export const count = (n: number, one: string, other = `${one}s`) => `${n.toLocaleString(locale)} ${plural.select(n) === "one" ? one : other}`

/** "45m", "2h 30m", "3d 4h": a length of time, for targets and averages. */
export const duration = (minutes: number) => {
	const m = Math.max(0, Math.round(minutes))
	if (m < 60) return `${m}m`
	const h = Math.floor(m / 60)
	if (h < 24) return m % 60 === 0 ? `${h}h` : `${h}h ${m % 60}m`
	const d = Math.floor(h / 24)
	return h % 24 === 0 ? `${d}d` : `${d}d ${h % 24}h`
}

/** "Dec 14" this year, "Dec 14, 2025" otherwise. */
export const day = (iso: string, now: string) => {
	const date = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso)
	const sameYear = iso.slice(0, 4) === now.slice(0, 4)
	return date.toLocaleDateString(locale, { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }), timeZone: iso.length === 10 ? "UTC" : timeZone })
}

/** "Since March 2023" */
export const monthYear = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString(locale, { month: "long", year: "numeric", timeZone: "UTC" })

/** The reader's calendar date for an ISO time. */
export const localDate = (iso: string) =>
	new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso)).slice(0, 10)

/** "9:14 AM" where the customer is, for "Local time". */
export const theirTime = (now: string, zone: string) => {
	try {
		return new Date(now).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit", timeZone: zone })
	} catch {
		return new Date(now).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit", timeZone })
	}
}

/** "Due today", "Due tomorrow", "Due Dec 14", "Overdue since Dec 1": a promised date beside today. */
export const dueText = (iso: string, today: string, now: string) => {
	if (iso === today) return "Due today"
	const days = Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000)
	if (days === 1) return "Due tomorrow"
	if (days < 0) return `Overdue since ${day(iso, now)}`
	return `Due ${day(iso, now)}`
}

/** A share as "92%". */
export const percent = (n: number) => `${Math.round(n * 100)}%`
