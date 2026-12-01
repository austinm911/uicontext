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
