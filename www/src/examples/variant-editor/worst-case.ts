import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { rebuildVariants, VariantEditor, VariantSet } from "../../../../src/VariantEditor.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.md, inlineSize: "min(100%, 48rem)" } })

// three options making 56 rows; a value longer than its column, a one-letter one, Arabic and Japanese;
// rows with no price, SKUs used twice, a sale price above the one it's compared with, stock in the millions
const options = [
	{ name: "Size", values: ["XS", "S", "M", "L", "XL", "XXL", "3XL"] },
	{ name: "Color", values: ["Heather charcoal with reflective piping", "رمادي فحمي", "藍色 🫐", "x"] },
	{ name: "Material", values: ["Organic cotton", "Recycled polyester blend"] },
]

export const worstShirt: VariantSet = {
	options,
	variants: rebuildVariants(options, [], 48).map((v, i) => ({
		...v,
		price: i % 9 === 4 ? null : i === 0 ? 1_284_000.5 : 48,
		compareAt: i === 1 ? 12 : i === 2 ? 60 : null,
		sku: i < 3 ? "TEE-DUPLICATE" : i === 3 ? "TEE-XS-HEATHERCHARCOALWITHREFLECTIVEPIPING-ORGANICCOTTON-2026" : "",
		stock: i === 0 ? 10_000_000 : i % 5 === 0 ? 0 : i % 7 === 0 ? null : i,
		offered: i % 11 !== 10,
	})),
}

const Message = UiSchema.TaggedEnum({ Changed: { value: VariantSet } })

export const VariantEditorWorstCase = Html.component({
	name: "VariantEditorWorstCase",
	model: Schema.Struct({ value: VariantSet }),
	message: Message,
}).make({
	init: () => ({ value: worstShirt }),
	update: { Changed: ($, { value }) => $.evolve({ value }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			VariantEditor(h, {
				key: "worst",
				props: { label: "Variants", value: model.value, price: 48, skuPrefix: "TEE", compareAt: true, locale: "en-US" },
				onEmit: { RequestedChange: ({ value }) => Message.Changed({ value }) },
			}),
		),
})

export const example = { title: "Worst case" }
