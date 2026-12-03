import type { Item, Property } from "../domain/Record.ts"
import { isoInstant, wallTime, zonedInstant } from "../dates/DateMath.ts"
import { choice } from "../tokens.stylex.ts"
import { eventColors, millis, type Occurrence } from "./Events.ts"

// A month of events on the record Calendar: each occurrence becomes a record dated by its start in
// the reader's zone, with its color as a swatch, so the Calendar's month grid, its "N more", its
// agenda on a phone and its drag to another day all work on events. A drop arrives as the Calendar's
// `RequestedEdit` of `start`, a new day with the same clock time; `movedToDay` turns it back into
// two instants, keeping the length.
//
//   const { records, fields } = monthRecords(occurrences, zone)
//   Calendar(h, { props: { label: "Events", records, fields, view: { start: "start" }, chip: ["color"], month }, ... })

const colorLabels: Record<(typeof eventColors)[number], string> = {
	gray: "Gray", red: "Red", orange: "Orange", yellow: "Yellow", green: "Green", blue: "Blue", indigo: "Indigo", purple: "Purple",
}

/** The fields an event record has: when it starts, and its color. */
export const monthFields: ReadonlyArray<Property> = [
	{ key: "start", label: "Starts", kind: "date" },
	{ key: "color", label: "Color", kind: "select", options: eventColors.map((c) => ({ value: c, label: colorLabels[c], glyph: { _tag: "Swatch", color: choice[c] } })) },
]

/** The occurrences as Calendar records, dated by their start in `zone`, in start order. */
export const monthRecords = (occurrences: ReadonlyArray<Occurrence>, zone: string): { readonly records: ReadonlyArray<Item>; readonly fields: ReadonlyArray<Property> } => ({
	fields: monthFields,
	records: occurrences.map((o) => {
		const at = o.allDay === true ? o.start : (() => {
			const w = wallTime(millis(o.start), zone)
			return `${w.date}T${w.time}`
		})()
		return {
			id: o.id,
			title: o.title,
			values: { start: at, color: o.color ?? "blue" },
			...(o.locked === undefined ? {} : { locked: o.locked }),
		}
	}),
})

/** An occurrence's new times after a drop on `value`, a day with its clock time ("2026-12-09T10:00"). */
export const movedToDay = (occurrence: Occurrence, value: string, zone: string): { readonly start: string; readonly end: string } => {
	if (occurrence.allDay === true) {
		const days = (Date.parse(`${occurrence.end}T00:00:00Z`) - Date.parse(`${occurrence.start}T00:00:00Z`)) / 86_400_000
		const start = value.slice(0, 10)
		return { start, end: new Date(Date.parse(`${start}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10) }
	}
	const time = value.length >= 16 ? value.slice(11, 16) : wallTime(millis(occurrence.start), zone).time
	const start = zonedInstant(value.slice(0, 10), time, zone).epochMillis
	return { start: isoInstant(start), end: isoInstant(start + millis(occurrence.end) - millis(occurrence.start)) }
}
