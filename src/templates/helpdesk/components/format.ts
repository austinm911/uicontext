import { timeZone } from "../../shared/clock.ts"
import { formatNumber, pluralOf } from "../../../domain/Format.ts"
import { formatTime, isoDay } from "../../../domain/Time.ts"

// How the helpdesk writes money, durations, dates and counts. One place, so every screen reads the same.

const whole = (n: number, locale: string) => formatNumber(n, locale, { style: "currency", currency: "USD", maximumFractionDigits: 0 })
const plural = (n: number, locale: string) => pluralOf(n, locale)

/** "$21,480" */
export const money = (n: number, locale = "en-US") => whole(n, locale)
/** "1 ticket", "3 tickets", "1,284 tickets" */
export const count = (n: number, one: string, other = `${one}s`, locale = "en-US") => `${formatNumber(n, locale)} ${plural(n, locale) === "one" ? one : other}`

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
export const day = (iso: string, now: string, locale = "en-US") => {
	const date = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso)
	const sameYear = iso.slice(0, 4) === now.slice(0, 4)
	return formatTime(date, { locale }, { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }), timeZone: iso.length === 10 ? "UTC" : timeZone })
}

/** "Since March 2023" */
export const monthYear = (iso: string, locale = "en-US") => formatTime(`${iso.slice(0, 10)}T12:00:00Z`, { locale }, { month: "long", year: "numeric", timeZone: "UTC" })

/** The reader's calendar date for an ISO time. */
export const localDate = (iso: string) =>
	isoDay(iso, timeZone)

/** "9:14 AM" where the customer is, for "Local time". */
export const theirTime = (now: string, zone: string, locale = "en-US") => {
	try {
		return formatTime(now, { locale }, { hour: "numeric", minute: "2-digit", timeZone: zone })
	} catch {
		return formatTime(now, { locale }, { hour: "numeric", minute: "2-digit", timeZone })
	}
}

/** "Due today", "Due tomorrow", "Due Dec 14", "Overdue since Dec 1": a promised date beside today. */
export const dueText = (iso: string, today: string, now: string, locale = "en-US") => {
	if (iso === today) return "Due today"
	const days = Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000)
	if (days === 1) return "Due tomorrow"
	if (days < 0) return `Overdue since ${day(iso, now, locale)}`
	return `Due ${day(iso, now, locale)}`
}

/** A share as "92%". */
export const percent = (n: number) => `${Math.round(n * 100)}%`
