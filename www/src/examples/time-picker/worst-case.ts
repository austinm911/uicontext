import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { sx } from "../../../../src/Sx.ts"
import { TimePicker } from "../../../../src/TimePicker.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xl, inlineSize: "min(100%, 16rem)" } })

const cases = [
	// every minute of the day: a list of 1,440 times
	{ key: "minute", dir: "ltr", value: "23:59", label: "Run the nightly reconciliation of every open purchase order at", locale: "en-US", step: 1 },
	// midnight, on a 24-hour clock
	{ key: "midnight", dir: "ltr", value: "00:00", label: "Sperrfrist endet", locale: "de-DE", step: 15 },
	// a window of a single slot
	{ key: "one", dir: "ltr", value: "12:00", label: "Lunch", locale: "en-US", step: 30, min: "12:00", max: "12:00" },
	// empty and required, with the app's long message
	{ key: "empty", dir: "ltr", value: null, label: "Pickup", locale: "en-US", step: 30, required: true, error: "Pick a time between 9:00 AM and 5:30 PM. The depot closes for lunch from noon to 1:00 PM." },
	// Japanese morning and afternoon
	{ key: "ja", dir: "ltr", value: "21:45", label: "配達希望時間", locale: "ja-JP", step: 15, hour12: true },
	// right to left
	{ key: "he", dir: "rtl", value: "07:30", label: "שעת איסוף", locale: "he-IL", step: 30 },
] as const

const Message = UiSchema.TaggedEnum({ Picked: { key: Schema.String, value: Schema.NullOr(Schema.String) } })

// 1,440 times, midnight, a single slot, an empty required field, Japanese and Hebrew
export const TimePickerWorstCase = Html.component({
	name: "TimePickerWorstCase",
	model: Schema.Struct({ values: Schema.Record(Schema.String, Schema.NullOr(Schema.String)) }),
	message: Message,
}).make({
	init: () => ({ values: Object.fromEntries(cases.map((c) => [c.key, c.value])) }),
	update: { Picked: ($, { key, value }) => $.evolve({ values: { ...$.model.values, [key]: value } }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			cases.map(({ key, dir, ...rest }) =>
				h.div.key(key).attrs({ dir, lang: rest.locale }).children(
					TimePicker(h, {
						key,
						props: { ...rest, id: `worst-time-${key}`, value: model.values[key] ?? null },
						onEmit: { RequestedChange: ({ value }) => Message.Picked({ key, value }) },
					}),
				)),
		),
})

export const example = { title: "Worst case" }
