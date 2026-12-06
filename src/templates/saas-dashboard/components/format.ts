import { timeZone } from "../../shared/clock.ts"
import { formatNumber, pluralOf } from "../../../domain/Format.ts"
import { formatTime, isoDay } from "../../../domain/Time.ts"

// How the dashboard writes numbers and dates. One place, so every screen reads the same.

// Each takes the reader's locale last.
export const number = (n: number, locale = "en-US") => formatNumber(n, locale)
export const money = (n: number, locale = "en-US") => formatNumber(n, locale, { style: "currency", currency: "USD", maximumFractionDigits: 0 })
export const percent = (n: number, digits = 1, locale = "en-US") => formatNumber(n, locale, { style: "percent", maximumFractionDigits: digits })
export const signedMoney = (n: number, locale = "en-US") => formatNumber(n, locale, { style: "currency", currency: "USD", maximumFractionDigits: 0, signDisplay: "exceptZero" })
export const count = (n: number, one: string, other = `${one}s`, locale = "en-US") => `${number(n, locale)} ${pluralOf(n, locale) === "one" ? one : other}`

/** The reader's calendar date for an ISO time. */
export const localDate = (iso: string) => isoDay(iso, timeZone)

/** "Dec 14, 2026" */
export const dateOf = (iso: string, locale = "en-US") => formatTime(iso, { locale }, { month: "short", day: "numeric", year: "numeric", timeZone })

/** "$1,240/mo", or "Trial" for an account that doesn't pay yet. */
export const perMonth = (mrr: number, locale = "en-US") => `${money(mrr, locale)}/mo`
