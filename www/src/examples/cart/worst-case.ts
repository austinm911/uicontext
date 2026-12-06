import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Cart, CartLine } from "../../../../src/Cart.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longTitle, longUrl } from "../_shared/worst-data.ts"
import { picture } from "../_shared/pictures.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.md, inlineSize: "min(100%, 26rem)" } })

// a name longer than the line, a word with nowhere to break, 99 of one thing, one left in stock, a
// picture missing, Arabic and Japanese, a one-letter name, a price in the millions
const lines: ReadonlyArray<CartLine> = [
	{ id: "long", name: longTitle, detail: "Oat · Extra extra large · Gift wrapped with a handwritten note", quantity: 99, unitPrice: 1_284_00, compareAt: 2_000_00, image: picture(128, 128, 0), href: longUrl },
	{ id: "word", name: germanLabel, quantity: 1, unitPrice: 0, stock: 1 },
	{ id: "rtl", name: "حقيبة قماشية مشمعة بمقابض جلدية", detail: "بيج · كبير", quantity: 3, unitPrice: 6800, stock: 3, image: picture(128, 128, 1) },
	{ id: "cjk", name: "陶器のマグカップ 🍵", detail: "スレート", quantity: 1, unitPrice: 2400, image: picture(128, 128, 2) },
	{ id: "x", name: "x", quantity: 1, unitPrice: 999_999_999 },
]

const Message = UiSchema.TaggedEnum({
	Quantity: { id: Schema.String, quantity: Schema.Number },
	Removed: { id: Schema.String },
	Restored: { line: CartLine, index: Schema.Number },
	Promo: { code: Schema.String },
	DroppedPromo: {},
	Checkout: {},
})

export const CartWorstCase = Html.component({
	name: "CartWorstCase",
	model: Schema.Struct({ lines: Schema.Array(CartLine), error: Schema.NullOr(Schema.String), busy: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ lines, error: "BLACKFRIDAY2026-NORTHWIND-EMPLOYEES expired on 30 November 2026 and can’t be used with items already on sale.", busy: false }),
	update: {
		Quantity: ($, { id, quantity }) => $.evolve({ lines: $.model.lines.map((l) => (l.id === id ? { ...l, quantity } : l)) }),
		Removed: ($, { id }) => $.evolve({ lines: $.model.lines.filter((l) => l.id !== id) }),
		Restored: ($, { line, index }) => $.evolve({ lines: [...$.model.lines.slice(0, index), line, ...$.model.lines.slice(index)] }),
		Promo: ($, { code }) => $.evolve({ error: `${code} isn’t a code we know.` }),
		DroppedPromo: ($) => $.model,
		Checkout: ($) => $.evolve({ busy: true }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			Cart(h, {
				key: "cart",
				props: {
					lines: model.lines,
					currency: "USD",
					locale: "en-US",
					shipping: 125_000,
					freeShippingAt: 100_000_000_000,
					busy: model.busy,
					taxRate: 0.0825,
					...(model.error === null ? {} : { promoError: model.error }),
				},
				onEmit: {
					RequestedQuantity: ({ id, quantity }) => Message.Quantity({ id, quantity }),
					RequestedRemove: ({ id }) => Message.Removed({ id }),
					RequestedRestore: ({ line, index }) => Message.Restored({ line, index }),
					RequestedPromo: ({ code }) => Message.Promo({ code }),
					RequestedRemovePromo: () => Message.DroppedPromo(),
					RequestedCheckout: () => Message.Checkout(),
				},
			}),
		),
})

export const example = { title: "Worst case" }
