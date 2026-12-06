import { timeZone } from "../../shared/clock.ts"
import { formatNumber, pluralOf } from "../../../domain/Format.ts"
import { formatTime, isoDay } from "../../../domain/Time.ts"

// How the analytics app writes numbers and dates. One place, so every screen reads the same.

// Each takes the reader's locale last.
export const number = (n: number, locale = "en-US") => formatNumber(n, locale)
export const compact = (n: number, locale = "en-US") => formatNumber(n, locale, { notation: "compact", maximumFractionDigits: 1 })
export const money = (n: number, locale = "en-US") => formatNumber(n, locale, { style: "currency", currency: "USD", maximumFractionDigits: 0 })
export const percent = (n: number, digits = 1, locale = "en-US") => formatNumber(n, locale, { style: "percent", maximumFractionDigits: digits })
export const signedPercent = (n: number, locale = "en-US") => formatNumber(n, locale, { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" })
export const count = (n: number, one: string, other = `${one}s`, locale = "en-US") => `${number(n, locale)} ${pluralOf(n, locale) === "one" ? one : other}`

/** The reader's calendar date for an ISO time. */
export const localDate = (iso: string) => isoDay(iso, timeZone)

/** "Dec 14", with the year when it isn't this one. */
export const day = (iso: string, today: string, locale = "en-US") => formatTime(`${iso.slice(0, 10)}T12:00:00Z`, { locale }, { month: "short", day: "numeric", ...(iso.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }), timeZone: "UTC" })

export const dateTime = (iso: string, locale = "en-US") => formatTime(iso, { locale }, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone })
