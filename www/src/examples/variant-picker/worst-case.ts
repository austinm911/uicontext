import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { sx } from "../../../../src/Sx.ts"
import { font, space } from "../../../../src/tokens.stylex.ts"
import type { ProductVariant, VariantSet } from "../../../../src/VariantEditor.ts"
import { VariantPicker } from "../../../../src/VariantPicker.ts"
import { longTitle } from "../_shared/worst-case.ts"

const styles = stylex.create({
	card: { display: "grid", gap: space.lg, inlineSize: "min(100%, 26rem)" },
	title: { margin: 0, fontSize: font.lg, fontWeight: 600, overflowWrap: "anywhere" },
})

// a value longer than the card, Arabic and Japanese, 24 sizes (a select), an option with one value,
// one color sold out in every size, one not made at all in some, prices from one cent to millions
const colors = ["Heather charcoal with reflective piping", "رمادي فحمي", "藍色", "x"]
const sizes = Array.from({ length: 24 }, (_, i) => `EU ${32 + i}`)
const materials = ["Organic cotton"]

const variants: ReadonlyArray<ProductVariant> = colors.flatMap((c, ci) =>
	sizes.map((s, si) => ({
		values: [c, s, materials[0]!],
		price: ci === 3 ? 0.01 : si === 23 ? 1_284_000 : 48,
		sku: `TEE-${ci}-${si}`,
		stock: ci === 1 ? 0 : si % 4 === 0 ? 1 : 10_000,
		offered: !(ci === 2 && si % 3 === 0),
	})))

const set: VariantSet = {
	options: [{ name: "Color", values: colors }, { name: "Size", values: sizes }, { name: "Material", values: materials }],
	variants,
}

const swatches = { [colors[0]!]: "#3f3f46", [colors[1]!]: "#52525b", [colors[2]!]: "#1e3a8a", x: "#fafafa" }

const Message = UiSchema.TaggedEnum({ Picked: { picked: Schema.Array(Schema.NullOr(Schema.String)) } })

export const VariantPickerWorstCase = Html.component({
	name: "VariantPickerWorstCase",
	model: Schema.Struct({ picked: Schema.Array(Schema.NullOr(Schema.String)) }),
	message: Message,
}).make({
	init: () => ({ picked: [colors[1]!, null, null] }),
	update: { Picked: ($, { picked }) => $.evolve({ picked }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.card)).children(
			h.h3.attrs(sx(styles.title)).children(longTitle),
			VariantPicker(h, { id: "worst", value: set, picked: model.picked, swatches, missing: true, locale: "en-US", onChange: (picked) => Message.Picked({ picked }) }),
		),
})

export const example = { title: "Worst case" }
