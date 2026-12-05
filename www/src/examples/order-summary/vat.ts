import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { OrderSummary } from "../../../../src/OrderSummary.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 24rem)" } })

// an invoice for a customer in Germany: VAT is inside the prices, and amounts are written the German way
export const Invoice = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		OrderSummary(h, {
			currency: "EUR",
			locale: "de-DE",
			taxIncluded: true,
			taxRate: 0.19,
			taxLabel: "VAT",
			lines: [
				{ id: "seats", name: "Business plan", detail: "Annual", quantity: 12, unitPrice: 14_400 },
				{ id: "sso", name: "SSO add-on", detail: "Annual", quantity: 1, unitPrice: 48_000 },
			],
			shipping: 0,
		}),
	)

export const example = { title: "Tax included, in euros", description: "`taxIncluded` shows the VAT inside the prices rather than adding it; `locale` writes the amounts.", order: 1 }
