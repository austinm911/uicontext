import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { FormField, Input, Select } from "../../../../src/FormControls.ts"
import { inAddons, InputAddons } from "../../../../src/InputAddons.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	form: { display: "grid", gap: space.xl, inlineSize: "min(100%, 22rem)" },
	unit: { blockSize: "100%", borderWidth: 0, borderRadius: 0, backgroundColor: "transparent", boxShadow: "none", paddingInlineStart: space.sm },
})

const Message = UiSchema.TaggedEnum({ ChangedPrice: { value: Schema.String }, ChangedCurrency: { value: Schema.String }, ChangedWeight: { value: Schema.String } })

// a product's price and shipping weight: the currency is a picker inside the field, the unit is fixed
export const ProductPrice = Html.component({
	name: "ProductPrice",
	model: Schema.Struct({ price: Schema.String, currency: Schema.String, weight: Schema.String }),
	message: Message,
}).make({
	init: () => ({ price: "48.00", currency: "USD", weight: "0.4" }),
	update: {
		ChangedPrice: ($, { value }) => $.evolve({ price: value }),
		ChangedCurrency: ($, { value }) => $.evolve({ currency: value }),
		ChangedWeight: ($, { value }) => $.evolve({ weight: value }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.form)).children(
			FormField(h, { id: "price", label: "Price" }, (field) =>
				InputAddons(
					h,
					{
						start: [{ text: model.currency === "EUR" ? "€" : model.currency === "GBP" ? "£" : "$" }],
						end: [{
							content: Select(h, { style: styles.unit })
								.attrs({ "aria-label": "Currency" })
								.value(model.currency)
								.on("change", ({ value }) => Message.ChangedCurrency({ value }))
								.children(["USD", "EUR", "GBP"].map((c) => h.option.key(c).attrs({ value: c }).children(c))),
						}],
					},
					Input(h, { style: inAddons }).attrs({ ...field, inputmode: "decimal" }).value(model.price).on("input", ({ value }) => Message.ChangedPrice({ value })),
				)),
			FormField(h, { id: "weight", label: "Shipping weight in kg" }, (field) =>
				InputAddons(h, { end: [{ text: "kg" }] }, Input(h, { style: inAddons }).attrs({ ...field, inputmode: "decimal" }).value(model.weight).on("input", ({ value }) => Message.ChangedWeight({ value })))),
		),
})

export const example = {
	title: "A price and a unit",
	description: "`content` takes any control, such as a currency picker. Fixed words are hidden from screen readers, so the label says “in kg”.",
	order: 1,
}
