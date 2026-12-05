import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { DateField } from "../../../../src/DateField.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { only } from "../../../../src/Emit.ts"

// One day in four readers' fields: the parts follow each locale's order and mark, and a
// right-to-left page keeps the numbers left to right.

const styles = stylex.create({
	grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(12rem, 1fr))", gap: space.lg, inlineSize: "min(100%, 34rem)" },
})

const Message = UiSchema.TaggedEnum({ CommittedDay: { value: Schema.NullOr(Schema.String) } })

const readers = [
	{ locale: "en-US", label: "Ship date (US)", dir: "ltr" },
	{ locale: "en-GB", label: "Ship date (UK)", dir: "ltr" },
	{ locale: "de-DE", label: "Versanddatum", dir: "ltr" },
	{ locale: "he-IL", label: "תאריך משלוח", dir: "rtl" },
] as const

export const LocaleDates = Html.component({
	name: "LocaleDates",
	model: Schema.Struct({ day: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ day: "2027-01-08" }),
	update: { CommittedDay: ($, { value }) => $.evolve({ day: value }) },
	view: (h, { day }) =>
		h.div.attrs(sx(styles.grid)).children(
			readers.map((reader) =>
				h.div.key(reader.locale).attrs({ dir: reader.dir, lang: reader.locale }).children(
					DateField(h, {
						key: reader.locale,
						props: { label: reader.label, id: `ship-${reader.locale}`, value: day, locale: reader.locale, today: "2026-12-02" },
						onEmit: only({ Committed: ({ value }) => Message.CommittedDay({ value }) }),
					}),
				),
			),
		),
})

export const example = {
	title: "Locales and right to left",
	description: "Month first in the US, day first in the UK and Germany, with a dot in German. Type in one and the others follow.",
	order: 2,
}
