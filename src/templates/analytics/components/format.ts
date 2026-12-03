import { timeZone } from "../../shared/clock.ts"

// How the analytics app writes numbers and dates. One place, so every screen reads the same.

const locale = "en-US"
const plural = new Intl.PluralRules(locale)
export const number = (n: number) => n.toLocaleString(locale)
export const compact = (n: number) => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n)
export const money = (n: number) => new Intl.NumberFormat(locale, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n)
export const percent = (n: number, digits = 1) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: digits }).format(n)
export const signedPercent = (n: number) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" }).format(n)
export const count = (n: number, one: string, other = `${one}s`) => `${number(n)} ${plural.select(n) === "one" ? one : other}`

/** The reader's calendar date for an ISO time. */
export const localDate = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso)).slice(0, 10)

/** "Dec 14", with the year when it isn't this one. */
export const day = (iso: string, today: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString(locale,
	{ month: "short", day: "numeric", ...(iso.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }), timeZone: "UTC" })

export const dateTime = (iso: string) => new Date(iso).toLocaleString(locale, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone })
