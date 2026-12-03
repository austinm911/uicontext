import { timeZone } from "../../shared/clock.ts"

// How the dashboard writes numbers and dates. One place, so every screen reads the same.

const locale = "en-US"
const plural = new Intl.PluralRules(locale)
export const number = (n: number) => n.toLocaleString(locale)
export const money = (n: number) => new Intl.NumberFormat(locale, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n)
export const percent = (n: number, digits = 1) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: digits }).format(n)
export const signedMoney = (n: number) => new Intl.NumberFormat(locale, { style: "currency", currency: "USD", maximumFractionDigits: 0, signDisplay: "exceptZero" }).format(n)
export const count = (n: number, one: string, other = `${one}s`) => `${number(n)} ${plural.select(n) === "one" ? one : other}`

/** The reader's calendar date for an ISO time. */
export const localDate = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso)).slice(0, 10)

/** "Dec 14, 2026" */
export const dateOf = (iso: string) => new Date(iso).toLocaleDateString(locale, { month: "short", day: "numeric", year: "numeric", timeZone })

/** "$1,240/mo", or "Trial" for an account that doesn't pay yet. */
export const perMonth = (mrr: number) => `${money(mrr)}/mo`
