import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { NumberInput } from "../../../../src/NumberInput.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.lg, inlineSize: "min(100%, 22rem)" } })

const Message = UiSchema.TaggedEnum({ Updated: { key: Schema.String, value: Schema.NullOr(Schema.Number) } })

const start: Record<string, number | null> = { budget: 1_284_000_000.5, yen: 98_765_432_100, seats: null, rtl: 1284, label: 10_000 }

// a billion in German, yen past ten digits, an empty required field with an error, Arabic digits, a label that wraps
export const NumberInputWorstCase = Html.component({
	name: "NumberInputWorstCase",
	model: Schema.Struct({ values: Schema.Record(Schema.String, Schema.NullOr(Schema.Number)) }),
	message: Message,
}).make({
	init: () => ({ values: start }),
	update: { Updated: ($, { key, value }) => $.evolve({ values: { ...$.model.values, [key]: value } }) },
	view: (h, { values }) => {
		const on = (key: string) => (value: number | null) => Message.Updated({ key, value })
		return h.div.attrs(sx(styles.wrap)).children(
			NumberInput(h, { key: "budget", label: "Jahresbudget", value: values.budget ?? null, format: { style: "currency", currency: "EUR" }, locale: "de-DE", step: 1000, onChange: on("budget") }),
			NumberInput(h, { key: "yen", label: "Contract value", value: values.yen ?? null, format: { style: "currency", currency: "JPY" }, locale: "ja-JP", step: 10000, onChange: on("yen") }),
			NumberInput(h, { key: "seats", label: "Seats", value: values.seats ?? null, min: 1, max: 500, required: true, suffix: "seats per workspace per month", placeholder: "0", error: "Enter how many seats, from 1 to 500.", onChange: on("seats") }),
			NumberInput(h, { key: "rtl", label: "الكمية", value: values.rtl ?? null, locale: "ar-EG", onChange: on("rtl") }),
			NumberInput(h, {
				key: "label",
				label: "Maximum number of automated follow-up reminders sent before a ticket is closed",
				value: values.label ?? null,
				min: 0,
				max: 10_000,
				description: "At the most allowed: + does nothing.",
				onChange: on("label"),
			}),
		)
	},
})

export const example = { title: "Worst case" }
