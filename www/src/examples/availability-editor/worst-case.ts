import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Availability } from "../../../../src/schedule/Availability.ts"
import { AvailabilityEditor } from "../../../../src/schedule/AvailabilityEditor.ts"
import { sx } from "../../../../src/Sx.ts"
import { now } from "../_shared/schedule.ts"

// Six stretches on Monday, two that overlap on Tuesday, one that ends before it starts on Wednesday,
// all of Thursday, half an hour on Sunday; fourteen overrides from last year to 2099; a zone with a
// long name; and a buffer, notice and window that aren't in the menus.

const at = (hour: number, minute = 0) => hour * 60 + minute

const worst: Availability = {
	timeZone: "America/Argentina/Buenos_Aires",
	weekly: [
		[{ start: at(0), end: at(0, 30) }],
		[{ start: at(6), end: at(7) }, { start: at(8), end: at(9) }, { start: at(10), end: at(11) }, { start: at(12), end: at(13) }, { start: at(14), end: at(15) }, { start: at(16), end: at(23, 45) }],
		[{ start: at(9), end: at(13) }, { start: at(12), end: at(17) }],
		[{ start: at(17), end: at(9) }],
		[{ start: at(0), end: at(24) }],
		[],
		[],
	],
	overrides: [
		{ date: "2025-12-24", ranges: [] },
		{ date: "2025-12-31", ranges: [{ start: at(9), end: at(12) }] },
		...["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-28", "2026-12-29", "2026-12-30"].map((date) => ({ date, ranges: [] })),
		{ date: "2026-12-31", ranges: [{ start: at(9), end: at(10) }, { start: at(11), end: at(12) }, { start: at(13), end: at(14) }] },
		{ date: "2027-01-02", ranges: [{ start: at(0), end: at(24) }] },
		{ date: "2027-03-15", ranges: [{ start: at(14), end: at(12) }] },
		{ date: "2030-06-01", ranges: [] },
		{ date: "2045-01-01", ranges: [] },
		{ date: "2099-12-31", ranges: [{ start: at(23), end: at(23, 15) }] },
	],
	bufferBefore: 45,
	bufferAfter: 90,
	minimumNotice: 10080,
	horizonDays: 365,
}

const styles = stylex.create({ frame: { inlineSize: "min(100%, 44rem)" } })

const Message = UiSchema.TaggedEnum({ RequestedAvailability: { value: Availability } })

export const AvailabilityEditorWorstCase = Html.component({
	name: "AvailabilityEditorWorstCase",
	model: Schema.Struct({ value: Availability }),
	message: Message,
}).make({
	init: () => ({ value: worst }),
	update: { RequestedAvailability: ($, { value }) => $.evolve({ value }) },
	view: (h, { value }) =>
		h.div.attrs(sx(styles.frame)).children(
			AvailabilityEditor(h, {
				props: { value, now, locale: "en-US" },
				onEmit: { RequestedChange: ({ value: next }) => Message.RequestedAvailability({ value: next }) },
			}),
		),
})

export const example = { title: "Worst case", stage: "fill" }
