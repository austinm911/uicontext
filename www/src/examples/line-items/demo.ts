import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { LineItems } from "../../../../src/LineItems.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 52rem)" } })

// a studio's invoice in euros: services at the standard rate, a printed book at the reduced one
export const StudioInvoice = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		LineItems(h, {
			key: "invoice",
			props: {
				label: "Invoice INV-2041",
				currency: "EUR",
				locale: "en-IE",
				taxRates: [0, 0.07, 0.19],
				defaultTaxRate: 0.19,
				value: [
					{ description: "Brand workshop, two days", quantity: 2, unitPrice: 1450, taxRate: 0.19 },
					{ description: "Logo and type system", quantity: 1, unitPrice: 3800, taxRate: 0.19 },
					{ description: "Printed brand book", quantity: 25, unitPrice: 18.4, taxRate: 0.07 },
					{ description: "Courier to Lisbon", quantity: 1, unitPrice: 42, taxRate: 0 },
				],
			},
		}),
	)

export const example = { title: "An invoice with tax rates" }
