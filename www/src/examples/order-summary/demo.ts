import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { OrderSummary } from "../../../../src/OrderSummary.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 24rem)" } })

// a drawn product shot, so the demo needs no image files
const shot = (fill: string) =>
	`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="#f3f4f6"/><path d="M14 16h20l-2 22H16z" fill="${fill}"/><path d="M19 16a5 5 0 0110 0" fill="none" stroke="${fill}" stroke-width="2"/></svg>`)}`

// a storefront checkout's summary: a sale price, a discount code, free shipping and sales tax
export const Checkout = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		OrderSummary(h, {
			title: "Order summary",
			card: true,
			currency: "USD",
			locale: "en-US",
			lines: [
				{ id: "tote", name: "Waxed canvas tote", detail: "Oat · Large", quantity: 1, unitPrice: 6800, compareAt: 8500, image: shot("#d6c7a1") },
				{ id: "mug", name: "Stoneware mug", detail: "Slate", quantity: 2, unitPrice: 2400, image: shot("#64748b") },
				{ id: "socks", name: "Merino socks, three pairs", detail: "M", quantity: 1, unitPrice: 3200, image: shot("#7c3aed") },
			],
			discount: { label: "WELCOME10", amount: 1480 },
			shipping: 0,
			taxRate: 0.0825,
		}),
	)

export const example = { title: "At checkout" }
