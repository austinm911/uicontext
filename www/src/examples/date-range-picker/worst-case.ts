import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { DateRange } from "../../../../src/dates/DateMath.ts"
import { DateRangePicker } from "../../../../src/DateRangePicker.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const today = "2026-12-01"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xl, inlineSize: "min(100%, 20rem)" } })

const cases = [
	// eight years: 2,892 days in one button
	{ key: "years", dir: "ltr", value: { start: "2019-01-01", end: "2026-12-01" }, label: "Reporting period for the consolidated annual statement of every subsidiary", locale: "en-US", max: today },
	// one day, compared with the day before
	{ key: "one", dir: "ltr", value: { start: today, end: today }, label: "Period", locale: "en-US", offerCompare: true, compare: true, max: today },
	// nothing picked yet, with the app's long message
	{ key: "empty", dir: "ltr", value: null, label: "Stay", locale: "en-US", placeholder: "Check-in and check-out", error: "Pick both days. Stays over 28 nights need a long-stay agreement first.", min: today, unavailable: { weekdays: [0] } },
	// right to left, across a new year
	{ key: "he", dir: "rtl", value: { start: "2026-12-28", end: "2027-01-03" }, label: "חופשה", locale: "he-IL" },
	// a German label, far in the future
	{ key: "de", dir: "ltr", value: { start: "2099-06-01", end: "2099-08-31" }, label: "Benachrichtigungseinstellungen gültig im Zeitraum", locale: "de-DE", presets: [] },
] as const

const Message = UiSchema.TaggedEnum({ Picked: { key: Schema.String, value: DateRange, compare: Schema.Boolean } })

const Picked = Schema.Struct({ value: Schema.NullOr(DateRange), compare: Schema.Boolean })

// eight years, one day, nothing picked, Hebrew across a new year, German in 2099
export const DateRangePickerWorstCase = Html.component({
	name: "DateRangePickerWorstCase",
	model: Schema.Struct({ ranges: Schema.Record(Schema.String, Picked) }),
	message: Message,
}).make({
	init: () => ({ ranges: Object.fromEntries(cases.map((c) => [c.key, { value: c.value, compare: "compare" in c && c.compare }])) }),
	update: { Picked: ($, { key, value, compare }) => $.evolve({ ranges: { ...$.model.ranges, [key]: { value, compare } } }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			cases.map(({ key, dir, ...rest }) =>
				h.div.key(key).attrs({ dir, lang: rest.locale }).children(
					DateRangePicker(h, {
						key,
						props: { ...rest, id: `worst-range-${key}`, value: model.ranges[key]?.value ?? null, compare: model.ranges[key]?.compare ?? false, today },
						onEmit: { RequestedChange: ({ value, compare }) => Message.Picked({ key, value, compare: compare !== null }) },
					}),
				)),
		),
})

export const example = { title: "Worst case" }
