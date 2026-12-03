import { timeZone } from "../../shared/clock.ts"

// How the CRM writes money, dates and counts. One place, so every screen reads the same.

const locale = "en-US"
const whole = new Intl.NumberFormat(locale, { style: "currency", currency: "USD", maximumFractionDigits: 0 })
const short = new Intl.NumberFormat(locale, { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 })
const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 })
const plural = new Intl.PluralRules(locale)

/** "$48,500", or "No amount" */
export const money = (n: number | null) => (n === null ? "No amount" : whole.format(n))
/** "$1.2M": for totals beside a heading */
export const moneyShort = (n: number) => short.format(n)
export const percentOf = (n: number) => percent.format(n)
/** "1 deal", "3 deals", "1,284 deals" */
export const count = (n: number, one: string, other = `${one}s`) => `${n.toLocaleString(locale)} ${plural.select(n) === "one" ? one : other}`

/** "Dec 14" this year, "Dec 14, 2025" otherwise; `today` is an ISO date. */
export const day = (iso: string, today: string) => {
	const date = new Date(`${iso.slice(0, 10)}T12:00:00Z`)
	const sameYear = iso.slice(0, 4) === today.slice(0, 4)
	return date.toLocaleDateString(locale, { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }), timeZone: "UTC" })
}

/** "Today", "Tomorrow", "Yesterday", "In 3 days", "4 days ago", or the date after a week. */
export const due = (iso: string, today: string) => {
	const days = Math.round((Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000)
	if (days === 0) return "Today"
	if (days === 1) return "Tomorrow"
	if (days === -1) return "Yesterday"
	if (Math.abs(days) < 7) return days > 0 ? `In ${days} days` : `${-days} days ago`
	return day(iso, today)
}

/** The reader's calendar date for an ISO time. */
export const localDate = (iso: string) => {
	const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso))
	return parts.slice(0, 10)
}

/** "2:40 PM" in the reader's zone. */
export const clockTime = (iso: string) => new Date(iso).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit", timeZone })

/** Days between two ISO dates or times, rounded. */
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)
