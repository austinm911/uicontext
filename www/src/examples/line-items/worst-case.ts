import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { LineItem, LineItems } from "../../../../src/LineItems.ts"
import { sx } from "../../../../src/Sx.ts"
import { germanLabel, longTitle, longUrl } from "../_shared/worst-data.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 52rem)" } })

// a description longer than its field, a word and a link with nowhere to break, 1,284 of something,
// a price in the billions and one of a cent, a fractional quantity, Arabic and Japanese, odd tax rates
const lines: ReadonlyArray<LineItem> = [
	{ description: longTitle, quantity: 1284, unitPrice: 1_284_000.5, taxRate: 0.19 },
	{ description: germanLabel, quantity: 0.25, unitPrice: 0.01, taxRate: 0.075 },
	{ description: longUrl, quantity: 1, unitPrice: 9_999_999_999.99, taxRate: 0.19 },
	{ description: "تصميم الهوية البصرية للعلامة التجارية", quantity: 3, unitPrice: 1450 },
	{ description: "印刷されたブランドブック 📘", quantity: 25, unitPrice: 18.4, taxRate: 0.075 },
	{ description: "x", quantity: 0, unitPrice: 0 },
]

const Message = UiSchema.TaggedEnum({ Edited: { lines: Schema.Array(LineItem) } })

export const LineItemsWorstCase = Html.component({
	name: "LineItemsWorstCase",
	model: Schema.Struct({ lines: Schema.Array(LineItem) }),
	message: Message,
}).make({
	init: () => ({ lines }),
	update: { Edited: ($, { lines }) => $.evolve({ lines }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			LineItems(h, {
				key: "invoice",
				props: { label: "Invoice INV-2026-NORTHWIND-INDUSTRIES-HOLDINGS-000001284", currency: "EUR", locale: "en-IE", taxRates: [0, 0.075, 0.19], value: model.lines },
				onEmit: { RequestedChange: ({ value }) => Message.Edited({ lines: value }) },
			}),
		),
})

export const example = { title: "Worst case" }
