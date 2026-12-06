import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { TimeZonePicker } from "../../../../src/TimeZonePicker.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { worstNow } from "../_shared/worst-case.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xl, inlineSize: "min(100%, 18rem)" } })

const cases = [
	// the longest city and region, and a label that wraps
	{ key: "long", dir: "ltr", value: "America/North_Dakota/New_Salem", localZone: "America/Argentina/Rio_Gallegos", label: "Time zone for invoices, payment reminders and the monthly statement", locale: "en-US" },
	// a quarter-hour offset, thirteen and three quarter hours ahead
	{ key: "chatham", dir: "ltr", value: "Pacific/Chatham", localZone: "Pacific/Chatham", label: "Zone", locale: "en-US", description: "UTC+13:45 in summer, UTC+12:45 in winter." },
	// twelve hours behind, a zone with no city
	{ key: "etc", dir: "ltr", value: "Etc/GMT+12", localZone: "Asia/Kathmandu", label: "Standort-Zeitzoneneinstellungen", locale: "de-DE" },
	// right to left
	{ key: "he", dir: "rtl", value: "Asia/Jerusalem", localZone: "Asia/Jerusalem", label: "אזור זמן", locale: "he-IL" },
	// Japanese, picking turned off
	{ key: "ja", dir: "ltr", value: "Asia/Tokyo", localZone: "Asia/Tokyo", label: "タイムゾーン", locale: "ja-JP", disabled: true },
] as const

const Message = UiSchema.TaggedEnum({ Picked: { key: Schema.String, value: Schema.String } })

// a long city and region, a quarter-hour offset, a zone with no city, Hebrew, Japanese
export const TimeZonePickerWorstCase = Html.component({
	name: "TimeZonePickerWorstCase",
	model: Schema.Struct({ zones: Schema.Record(Schema.String, Schema.String) }),
	message: Message,
}).make({
	init: () => ({ zones: Object.fromEntries(cases.map((c) => [c.key, c.value])) }),
	update: { Picked: ($, { key, value }) => $.evolve({ zones: { ...$.model.zones, [key]: value } }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			cases.map(({ key, dir, ...rest }) =>
				h.div.key(key).attrs({ dir, lang: rest.locale }).children(
					TimeZonePicker(h, {
						key,
						props: { ...rest, id: `worst-zone-${key}`, value: model.zones[key] ?? rest.value, now: worstNow },
						onEmit: { RequestedChange: ({ value }) => Message.Picked({ key, value }) },
					}),
				)),
		),
})

export const example = { title: "Worst case" }
