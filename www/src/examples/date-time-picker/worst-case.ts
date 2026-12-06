import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { DateTimePicker } from "../../../../src/DateTimePicker.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { worstNow } from "../_shared/worst-case.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xxl, inlineSize: "min(100%, 24rem)" } })

const cases = [
	// 25 hours apart: the zone is a day ahead of the reader's
	{ key: "far", dir: "ltr", value: "2026-12-31T23:30", timeZone: "Pacific/Kiritimati", localZone: "Pacific/Pago_Pago", label: "Quarterly all-hands for every office in the Asia Pacific and Pacific Islands regions", locale: "en-US", zonePicker: true },
	// a time that happens twice the night the clocks go back
	{ key: "twice", dir: "ltr", value: "2027-11-07T01:30", timeZone: "America/New_York", localZone: "America/New_York", label: "Database failover drill", locale: "en-US", step: 15 },
	// nothing picked, with the app's long message
	{ key: "empty", dir: "ltr", value: null, timeZone: "Europe/Berlin", localZone: "Europe/Berlin", label: "Lieferung", locale: "de-DE", error: "Wählen Sie Tag und Uhrzeit. Lieferungen am Wochenende kosten einen Aufpreis.", unavailable: { weekdays: [0] } },
	// right to left, the last minute of the century
	{ key: "he", dir: "rtl", value: "2099-12-31T23:59", timeZone: "Asia/Jerusalem", localZone: "Asia/Jerusalem", label: "מועד השקה", locale: "he-IL", step: 1 },
] as const

const Chosen = Schema.Struct({ value: Schema.NullOr(Schema.String), timeZone: Schema.String })

const Message = UiSchema.TaggedEnum({ Picked: { key: Schema.String, value: Schema.NullOr(Schema.String), timeZone: Schema.String } })

// a zone a day ahead, a time that happens twice, nothing picked in German, Hebrew in 2099
export const DateTimePickerWorstCase = Html.component({
	name: "DateTimePickerWorstCase",
	model: Schema.Struct({ picks: Schema.Record(Schema.String, Chosen) }),
	message: Message,
}).make({
	init: () => ({ picks: Object.fromEntries(cases.map((c) => [c.key, { value: c.value, timeZone: c.timeZone }])) }),
	update: { Picked: ($, { key, value, timeZone }) => $.evolve({ picks: { ...$.model.picks, [key]: { value, timeZone } } }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			cases.map(({ key, dir, ...rest }) =>
				h.div.key(key).attrs({ dir, lang: rest.locale }).children(
					DateTimePicker(h, {
						key,
						props: { ...rest, id: `worst-when-${key}`, value: model.picks[key]?.value ?? null, timeZone: model.picks[key]?.timeZone ?? rest.timeZone, now: worstNow },
						onEmit: { RequestedChange: ({ value, timeZone }) => Message.Picked({ key, value, timeZone }) },
					}),
				)),
		),
})

export const example = { title: "Worst case" }
