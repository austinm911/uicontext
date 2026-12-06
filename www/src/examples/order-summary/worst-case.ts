import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { OrderSummary } from "../../../../src/OrderSummary.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longTitle } from "../_shared/worst-data.ts"
import { picture } from "../_shared/pictures.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xl, inlineSize: "min(100%, 24rem)" } })

// a name longer than the line, a word with nowhere to break, a quantity of 1,284, a sale, a picture
// missing, Arabic and Japanese, a long discount code; then yen with no minor units and shipping not known yet
export const OrderSummaryWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		OrderSummary(h, {
			title: "Order summary",
			card: true,
			currency: "USD",
			locale: "en-US",
			lines: [
				{ id: "long", name: longTitle, detail: "Oat · Extra extra large · Gift wrapped with a handwritten note", quantity: 1284, unitPrice: 99_999, compareAt: 149_999, image: picture(48, 48, 0) },
				{ id: "word", name: germanLabel, quantity: 1, unitPrice: 0 },
				{ id: "rtl", name: "حقيبة قماشية مشمعة", detail: "بيج · كبير", quantity: 2, unitPrice: 6800, image: picture(48, 48, 1) },
				{ id: "cjk", name: "陶器のマグカップ 🍵", quantity: 1, unitPrice: 2400, image: picture(48, 48, 2) },
				{ id: "x", name: "x", quantity: 99, unitPrice: 1 },
			],
			discount: { label: "BLACKFRIDAY2026-NORTHWIND-EMPLOYEES", amount: 1_000_000 },
			shipping: 125_000,
			taxRate: 0.0825,
		}),
		OrderSummary(h, {
			card: true,
			currency: "JPY",
			locale: "ja-JP",
			lines: [{ id: "one", name: "T", quantity: 1, unitPrice: 1_284_000 }],
			taxRate: 0.1,
			taxIncluded: true,
			taxLabel: "消費税",
		}),
	)

export const example = { title: "Worst case" }
