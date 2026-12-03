import { addDays, epochDay, type IsoDate, isoInstant, minutesOf, type TimeZoneId, wallTime, zonedInstant } from "../dates/DateMath.ts"
import { millis, type Occurrence } from "./Events.ts"

// Where occurrences sit on a time grid: cut into one piece per day they touch (an event past
// midnight shows on both days), each piece at its clock minutes in the grid's zone, and pieces that
// overlap set side by side in columns. A piece widens into the columns to its end that nothing beside
// it uses, so a short clash doesn't make a whole morning narrow.

export interface DaySegment {
	readonly occurrence: Occurrence
	/** minutes after the day's midnight, 0 to 1440 */
	readonly top: number
	readonly bottom: number
	/** the occurrence started on an earlier day, or ends on a later one */
	readonly continuesBefore: boolean
	readonly continuesAfter: boolean
}

export interface PlacedSegment extends DaySegment {
	/** its column, from 0, and how many columns its cluster has */
	readonly column: number
	readonly columns: number
	/** how many columns it spans, from its own */
	readonly span: number
}

/** The instant a day starts in a zone, in milliseconds. */
export const dayStart = (day: IsoDate, zone: TimeZoneId) => zonedInstant(day, "00:00", zone).epochMillis

/** The clock minutes of an instant in `zone`, after midnight. */
export const clockMinutes = (ms: number, zone: TimeZoneId) => minutesOf(wallTime(ms, zone).time)

/** How long a day is in a zone, in minutes: 1380 or 1500 on the nights the clocks change. */
export const dayLength = (day: IsoDate, zone: TimeZoneId) => Math.round((dayStart(addDays(day, 1), zone) - dayStart(day, zone)) / 60_000)

/** The timed occurrences that touch `day` in `zone`, as pieces of that day. */
export const segmentsOfDay = (occurrences: ReadonlyArray<Occurrence>, day: IsoDate, zone: TimeZoneId, minimum = 15): ReadonlyArray<DaySegment> => {
	const lo = dayStart(day, zone)
	const hi = dayStart(addDays(day, 1), zone)
	const out: Array<DaySegment> = []
	for (const occurrence of occurrences) {
		if (occurrence.allDay === true) continue
		const start = millis(occurrence.start)
		const end = Math.max(millis(occurrence.end), start)
		// a zero-length event still shows on the day it's on
		if (!(start < hi && (end > lo || (end === start && start >= lo)))) continue
		const continuesBefore = start < lo
		const continuesAfter = end > hi
		// clock minutes, so 9:00 sits at 9:00 even on a 23-hour day; an hour the clocks repeat shares rows
		const top = continuesBefore ? 0 : clockMinutes(start, zone)
		let bottom = continuesAfter || end === hi ? 1440 : clockMinutes(end, zone)
		// on the night the clocks go back an end can read earlier than its start: use the real length
		if (bottom <= top) bottom = top + Math.round((Math.min(end, hi) - Math.max(start, lo)) / 60_000)
		bottom = Math.min(1440, Math.max(bottom, top + minimum))
		out.push({ occurrence, top: Math.min(top, 1440 - minimum), bottom, continuesBefore, continuesAfter })
	}
	return out
}

/**
 * Columns for one day's pieces: a cluster of pieces that overlap (directly or through others) shares
 * one set of columns; each piece takes the first free column, then spans the free ones to its end.
 */
export const layoutDay = (segments: ReadonlyArray<DaySegment>): ReadonlyArray<PlacedSegment> => {
	const sorted = [...segments].sort((a, b) => a.top - b.top || b.bottom - a.bottom || a.occurrence.id.localeCompare(b.occurrence.id))
	const out: Array<PlacedSegment> = []
	let cluster: Array<{ segment: DaySegment; column: number }> = []
	let clusterEnd = -1
	const flush = () => {
		const columns = cluster.reduce((n, c) => Math.max(n, c.column + 1), 0)
		for (const { segment, column } of cluster) {
			let span = 1
			while (column + span < columns && !cluster.some((o) => o.column === column + span && overlaps(o.segment, segment))) span++
			out.push({ ...segment, column, columns, span })
		}
		cluster = []
		clusterEnd = -1
	}
	for (const segment of sorted) {
		if (cluster.length > 0 && segment.top >= clusterEnd) flush()
		const taken = new Set(cluster.filter((c) => overlaps(c.segment, segment)).map((c) => c.column))
		let column = 0
		while (taken.has(column)) column++
		cluster.push({ segment, column })
		clusterEnd = Math.max(clusterEnd, segment.bottom)
	}
	if (cluster.length > 0) flush()
	return out
}

const overlaps = (a: DaySegment, b: DaySegment) => a.top < b.bottom && b.top < a.bottom

export interface AllDayBar {
	readonly occurrence: Occurrence
	/** the first and last shown day it covers, as indexes into the days */
	readonly from: number
	readonly to: number
	readonly lane: number
	readonly continuesBefore: boolean
	readonly continuesAfter: boolean
}

/** All-day occurrences (and timed ones of a day or longer) as bars across the shown days, in lanes. */
export const allDayBars = (occurrences: ReadonlyArray<Occurrence>, days: ReadonlyArray<IsoDate>, zone: TimeZoneId): ReadonlyArray<AllDayBar> => {
	if (days.length === 0) return []
	const first = epochDay(days[0]!)
	const last = epochDay(days[days.length - 1]!)
	const spans = occurrences.flatMap((occurrence) => {
		const range = allDayRange(occurrence, zone)
		if (range === null) return []
		const a = epochDay(range.start)
		const b = epochDay(range.end)
		if (b < first || a > last) return []
		return [{ occurrence, a, b, from: Math.max(a, first) - first, to: Math.min(b, last) - first }]
	}).sort((x, y) => x.a - y.a || y.b - x.b || x.occurrence.title.localeCompare(y.occurrence.title))
	const lanes: Array<number> = []
	return spans.map((span) => {
		let lane = lanes.findIndex((end) => end < span.from)
		if (lane === -1) lane = lanes.length
		lanes[lane] = span.to
		return { occurrence: span.occurrence, from: span.from, to: span.to, lane, continuesBefore: span.a < first, continuesAfter: span.b > last }
	})
}

/** The days an occurrence covers in the all-day row, or null for one that belongs on the grid. */
export const allDayRange = (occurrence: Occurrence, zone: TimeZoneId): { readonly start: IsoDate; readonly end: IsoDate } | null => {
	if (occurrence.allDay === true) return { start: occurrence.start, end: occurrence.end }
	const start = millis(occurrence.start)
	const end = millis(occurrence.end)
	// a timed event of 24 hours or more reads as days, as a trip or a conference does
	if (end - start < 86_400_000) return null
	return { start: wallTime(start, zone).date, end: wallTime(end - 1, zone).date }
}

/** The occurrence belongs on the grid's hours rather than the all-day row. */
export const isTimed = (occurrence: Occurrence, zone: TimeZoneId) => allDayRange(occurrence, zone) === null

/** The instant at `minute` past midnight on `day` in `zone`, as ISO; past 24:00 rolls into the next day. */
export const instantAt = (day: IsoDate, minute: number, zone: TimeZoneId): string => {
	const days = Math.floor(minute / 1440)
	const m = minute - days * 1440
	const date = addDays(day, days)
	const time = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`
	return isoInstant(zonedInstant(date, time, zone).epochMillis)
}
