import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Recurrence, RecurrenceEditor } from "../../../../src/RecurrenceEditor.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const from = "2026-12-01T12:00"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xxl, inlineSize: "min(100%, 34rem)" } })

const base: Recurrence = {
	frequency: "weekly",
	interval: 1,
	starts: "2026-12-01",
	times: ["09:00"],
	weekdays: [1],
	monthBy: "day",
	monthDay: 1,
	nth: 1,
	nthWeekday: 1,
	ends: "never",
	until: "",
	count: 10,
}

const cases: ReadonlyArray<{ readonly key: string; readonly dir: "ltr" | "rtl"; readonly label: string; readonly locale: string; readonly timeZone?: string; readonly rule: Recurrence }> = [
	// every day of the week, six times a day, a long sentence, 999 runs
	{
		key: "busy",
		dir: "ltr",
		label: "Sync inventory counts from every warehouse to the storefront and the accounting ledger",
		locale: "en-US",
		timeZone: "America/Argentina/Buenos_Aires",
		rule: { ...base, weekdays: [0, 1, 2, 3, 4, 5, 6], times: ["00:00", "04:15", "08:30", "12:45", "17:00", "23:59"], ends: "after", count: 999 },
	},
	// the 31st, every 99 months: most months skip it
	{ key: "rare", dir: "ltr", label: "Archive", locale: "en-US", rule: { ...base, frequency: "monthly", interval: 99, monthDay: 31 } },
	// ended before today: no more runs
	{ key: "ended", dir: "ltr", label: "Benachrichtigungseinstellungen prüfen", locale: "de-DE", timeZone: "Europe/Berlin", rule: { ...base, frequency: "monthly", monthBy: "weekday", nth: -1, nthWeekday: 5, starts: "2025-01-01", ends: "on", until: "2025-06-30" } },
	// right to left, every hour at :59
	{ key: "he", dir: "rtl", label: "גיבוי", locale: "he-IL", timeZone: "Asia/Jerusalem", rule: { ...base, frequency: "hourly", times: ["00:59"] } },
]

const Message = UiSchema.TaggedEnum({ Changed: { key: Schema.String, rule: Recurrence } })

// six times a day every day, the 31st every 99 months, a rule that ended, Hebrew every hour
export const RecurrenceEditorWorstCase = Html.component({
	name: "RecurrenceEditorWorstCase",
	model: Schema.Struct({ rules: Schema.Record(Schema.String, Recurrence) }),
	message: Message,
}).make({
	init: () => ({ rules: Object.fromEntries(cases.map((c) => [c.key, c.rule])) }),
	update: { Changed: ($, { key, rule }) => $.evolve({ rules: { ...$.model.rules, [key]: rule } }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			cases.map((c) =>
				h.div.key(c.key).attrs({ dir: c.dir, lang: c.locale }).children(
					RecurrenceEditor(h, {
						key: c.key,
						props: {
							id: `worst-repeat-${c.key}`,
							label: c.label,
							locale: c.locale,
							value: model.rules[c.key] ?? c.rule,
							from,
							...(c.timeZone === undefined ? {} : { timeZone: c.timeZone }),
						},
						onEmit: { RequestedChange: ({ value }) => Message.Changed({ key: c.key, rule: value }) },
					}),
				)),
		),
})

export const example = { title: "Worst case" }
