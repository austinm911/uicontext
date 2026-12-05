import type { Html } from "effect/ui/html"
import { OrderSummary } from "../../../../src/OrderSummary.ts"

export const Summary = <M>(h: Html.H<M>) =>
	OrderSummary(h, { currency: "USD", lines: [{ id: "mug", name: "Stoneware mug", quantity: 2, unitPrice: 2400 }], shipping: 0, taxRate: 0.0825 })
