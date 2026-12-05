import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { NumberInput } from "../../../../src/NumberInput.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(12rem, 1fr))", gap: space.xl, inlineSize: "min(100%, 34rem)" } })

const Message = UiSchema.TaggedEnum({ UpdatedValue: { field: Schema.String, value: Schema.NullOr(Schema.Number) } })

// the reader's number format: a German price, a weight, a discount, an annual budget, and a limit only an admin sets
export const NumberFormats = Html.component({
	name: "NumberFormats",
	model: Schema.Struct({ values: Schema.Record(Schema.String, Schema.NullOr(Schema.Number)) }),
	message: Message,
}).make({
	init: () => ({ values: { price: 1234.5, weight: 2.4, discount: 0.15, budget: 1250000, limit: 50 } }),
	update: { UpdatedValue: ($, { field, value }) => $.evolve({ values: (v) => ({ ...v, [field]: value }) }) },
	view: (h, { values }) => {
		const field = (key: string) => ({ key, value: values[key] ?? null, onChange: (value: number | null) => Message.UpdatedValue({ field: key, value }) })
		return h.div.attrs(sx(styles.grid)).children(
			NumberInput(h, { ...field("price"), label: "Preis", locale: "de-DE", step: 0.5, min: 0, format: { style: "currency", currency: "EUR" } }),
			NumberInput(h, { ...field("weight"), label: "Parcel weight", step: 0.1, min: 0, max: 30, format: { style: "unit", unit: "kilogram", maximumFractionDigits: 1 } }),
			NumberInput(h, { ...field("discount"), label: "Discount", step: 0.05, min: 0, max: 1, format: { style: "percent" } }),
			NumberInput(h, { ...field("budget"), label: "Annual budget", step: 1000, min: 0, format: { style: "currency", currency: "USD", maximumFractionDigits: 0 }, buttons: false }),
			NumberInput(h, { ...field("limit"), label: "API calls per minute", readOnly: true, description: "Set by your workspace admin." }),
			NumberInput(h, { ...field("empty"), label: "Retries", min: 0, max: 10, placeholder: "Default (3)", error: "Choose 0 to 10." }),
		)
	},
})

export const example = {
	title: "Formats and states",
	description: "Currency in German, a unit, a percentage, a big budget with no buttons, read-only, and an error.",
	order: 1,
}
