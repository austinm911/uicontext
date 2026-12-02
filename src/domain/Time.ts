// Time is data. Every timestamp a component takes is an ISO 8601 string; the component formats it
// for the reader with its `locale` and `timeZone` props (the reader's own when left out).

export interface TimeFormat {
	readonly locale?: string | undefined
	readonly timeZone?: string | undefined
}

/**
 * An ISO timestamp as the reader reads it: with `options` (a medium date and a short time by
 * default) in `locale` and `timeZone`. Returns the input unchanged when it isn't a date.
 */
export const formatTime = (
	iso: string,
	format: TimeFormat = {},
	options: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" },
) => {
	const date = new Date(iso)
	if (Number.isNaN(date.getTime())) return iso
	return new Intl.DateTimeFormat(format.locale, {
		...options,
		...(format.timeZone === undefined ? {} : { timeZone: format.timeZone }),
	}).format(date)
}

const UNITS: ReadonlyArray<readonly [Intl.RelativeTimeFormatUnit, number]> = [
	["day", 24 * 3600],
	["hour", 3600],
	["minute", 60],
]
const WEEK = 7 * 24 * 3600

const yearOf = (date: Date, timeZone: string | undefined) =>
	new Intl.DateTimeFormat("en", { year: "numeric", ...(timeZone === undefined ? {} : { timeZone }) }).format(date)

/**
 * How long ago (or until) `iso` is from `now`: "2 hours ago", "in 3 days". From a week away it's a
 * date instead ("Nov 3", or "Nov 3, 2024" in another year), since "47 days ago" makes people count.
 * Without `now`, the date and time.
 */
export const relativeTime = (iso: string, now: string | undefined, format: TimeFormat = {}) => {
	const date = new Date(iso)
	if (Number.isNaN(date.getTime())) return iso
	const reference = new Date(now ?? "")
	if (now === undefined || Number.isNaN(reference.getTime())) return formatTime(iso, format)
	const seconds = (date.getTime() - reference.getTime()) / 1000
	if (Math.abs(seconds) >= WEEK) {
		return formatTime(
			iso,
			format,
			yearOf(date, format.timeZone) === yearOf(reference, format.timeZone)
				? { month: "short", day: "numeric" }
				: { dateStyle: "medium" },
		)
	}
	const rtf = new Intl.RelativeTimeFormat(format.locale, { numeric: "auto" })
	for (const [unit, size] of UNITS) {
		if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit)
	}
	return rtf.format(0, "minute")
}

/** The calendar day an instant falls on in `timeZone`: its year, and days since 1970. */
const calendarDay = (date: Date, timeZone: string | undefined) => {
	const parts = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", ...(timeZone === undefined ? {} : { timeZone }) })
		.formatToParts(date)
	const part = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0)
	return { year: part("year"), day: Math.round(Date.UTC(part("year"), part("month") - 1, part("day")) / 86_400_000) }
}

/**
 * When something last happened, as a list of conversations says it: the time for today
 * ("7:34 PM"), "Yesterday", the weekday within the week ("Tuesday"), then the date ("Nov 12").
 * Relative to `now`, an ISO timestamp the app keeps, so a view never reads the clock.
 */
export const formatStamp = (iso: string, now: string, format: TimeFormat = {}) => {
	const date = new Date(iso)
	const today = new Date(now)
	if (Number.isNaN(date.getTime()) || Number.isNaN(today.getTime())) return iso
	const zone = format.timeZone === undefined ? {} : { timeZone: format.timeZone }
	const then = calendarDay(date, format.timeZone)
	const current = calendarDay(today, format.timeZone)
	const days = current.day - then.day
	if (days <= 0) return new Intl.DateTimeFormat(format.locale, { timeStyle: "short", ...zone }).format(date)
	if (days === 1) {
		const word = new Intl.RelativeTimeFormat(format.locale, { numeric: "auto" }).format(-1, "day")
		return word.charAt(0).toLocaleUpperCase(format.locale) + word.slice(1)
	}
	if (days < 7) return new Intl.DateTimeFormat(format.locale, { weekday: "long", ...zone }).format(date)
	return new Intl.DateTimeFormat(format.locale, { month: "short", day: "numeric", ...(then.year === current.year ? {} : { year: "numeric" }), ...zone })
		.format(date)
}

/**
 * How long ago, in a sidebar's few characters: "now", "20m", "2h", "3d", "2w", then the date
 * ("Oct 3") after four weeks. A time in the future reads "now".
 */
export const formatAge = (iso: string, now: string, format: TimeFormat = {}) => {
	const ms = Date.parse(now) - Date.parse(iso)
	if (Number.isNaN(ms)) return iso
	const minutes = Math.floor(ms / 60_000)
	if (minutes < 1) return "now"
	if (minutes < 60) return `${minutes}m`
	const hours = Math.floor(minutes / 60)
	if (hours < 24) return `${hours}h`
	const days = Math.floor(hours / 24)
	if (days < 7) return `${days}d`
	if (days < 28) return `${Math.floor(days / 7)}w`
	return formatTime(iso, format, { month: "short", day: "numeric" })
}
