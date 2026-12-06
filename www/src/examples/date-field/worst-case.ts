import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { DateField } from "../../../../src/DateField.ts"
import { only } from "../../../../src/Emit.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const today = "2026-12-01"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xl, inlineSize: "min(100%, 18rem)" } })

const cases = [
	// a German label that wraps, the parts in German order
	{ key: "de", dir: "ltr", value: "2026-12-01", label: "Voraussichtliches Lieferdatum der Ersatzteilbestellung", locale: "de-DE" },
	// the last day there is, and a long hint
	{ key: "far", dir: "ltr", value: "9999-12-31", label: "Contract renewal", locale: "en-US", description: "Leave it as is for a contract that runs until someone ends it in writing." },
	// empty and required, with the app's long message
	{ key: "empty", dir: "ltr", value: null, label: "Date of birth", locale: "en-US", required: true, error: "Enter the date of birth exactly as it appears on the passport, including the four-digit year." },
	// right to left: the numbers still read left to right
	{ key: "he", dir: "rtl", value: "2031-02-28", label: "תאריך תפוגה של הדרכון", locale: "he-IL" },
	// read only, a year from long ago
	{ key: "old", dir: "ltr", value: "1901-01-01", label: "Founded", locale: "en-GB", readOnly: true },
] as const

const Message = UiSchema.TaggedEnum({ Committed: { key: Schema.String, value: Schema.NullOr(Schema.String) } })

// a label that wraps, year 9999, an empty required field, Hebrew, a read-only day from 1901
export const DateFieldWorstCase = Html.component({
	name: "DateFieldWorstCase",
	model: Schema.Struct({ values: Schema.Record(Schema.String, Schema.NullOr(Schema.String)) }),
	message: Message,
}).make({
	init: () => ({ values: Object.fromEntries(cases.map((c) => [c.key, c.value])) }),
	update: { Committed: ($, { key, value }) => $.evolve({ values: { ...$.model.values, [key]: value } }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			cases.map(({ key, dir, ...rest }) =>
				h.div.key(key).attrs({ dir, lang: rest.locale }).children(
					DateField(h, {
						key,
						props: { ...rest, id: `worst-date-${key}`, value: model.values[key] ?? null, today },
						onEmit: only({ Committed: ({ value }) => Message.Committed({ key, value }) }),
					}),
				)),
		),
})

export const example = { title: "Worst case" }
