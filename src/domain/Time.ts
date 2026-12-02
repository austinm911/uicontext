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
