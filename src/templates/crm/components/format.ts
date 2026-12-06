import { timeZone } from "../../shared/clock.ts"
import { formatNumber, pluralOf } from "../../../domain/Format.ts"
import { formatTime, isoDay } from "../../../domain/Time.ts"

// How the CRM writes money, dates and counts. One place, so every screen reads the same.

const whole = (n: number, locale: string) => formatNumber(n, locale, { style: "currency", currency: "USD", maximumFractionDigits: 0 })
const short = (n: number, locale: string) => formatNumber(n, locale, { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 })
const percent = (n: number, locale: string) => formatNumber(n, locale, { style: "percent", maximumFractionDigits: 0 })
const plural = (n: number, locale: string) => pluralOf(n, locale)

/** "$48,500", or "No amount" */
export const money = (n: number | null, locale = "en-US") => (n === null ? "No amount" : whole(n, locale))
/** "$1.2M": for totals beside a heading */
export const moneyShort = (n: number, locale = "en-US") => short(n, locale)
export const percentOf = (n: number, locale = "en-US") => percent(n, locale)
/** "1 deal", "3 deals", "1,284 deals" */
export const count = (n: number, one: string, other = `${one}s`, locale = "en-US") => `${formatNumber(n, locale)} ${plural(n, locale) === "one" ? one : other}`

/** "Dec 14" this year, "Dec 14, 2025" otherwise; `today` is an ISO date. */
export const day = (iso: string, today: string, locale = "en-US") => {
	const date = new Date(`${iso.slice(0, 10)}T12:00:00Z`)
	const sameYear = iso.slice(0, 4) === today.slice(0, 4)
	return formatTime(date, { locale }, { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }), timeZone: "UTC" })
}

/** "Today", "Tomorrow", "Yesterday", "In 3 days", "4 days ago", or the date after a week. */
export const due = (iso: string, today: string, locale = "en-US") => {
	const days = Math.round((Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000)
	if (days === 0) return "Today"
	if (days === 1) return "Tomorrow"
	if (days === -1) return "Yesterday"
	if (Math.abs(days) < 7) return days > 0 ? `In ${days} days` : `${-days} days ago`
	return day(iso, today, locale)
}

/** The reader's calendar date for an ISO time. */
export const localDate = (iso: string) => {
	const parts = isoDay(iso, timeZone)
	return parts.slice(0, 10)
}

/** "2:40 PM" in the reader's zone. */
export const clockTime = (iso: string, locale = "en-US") => formatTime(iso, { locale }, { hour: "numeric", minute: "2-digit", timeZone })

/** Days between two ISO dates or times, rounded. */
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)
