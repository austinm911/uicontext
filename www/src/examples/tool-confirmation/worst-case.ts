import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { AgentConfirmPreview } from "../../../../src/agent/AgentConfirm.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { aleksandra, longEmail, longTitle, longUrl } from "../_shared/worst-data.ts"

const styles = stylex.create({ column: { display: "grid", gap: space.xl, inlineSize: "min(100%, 30rem)" } })

// A refund with a long name, an address and a link with nowhere to break, Arabic, a big amount, an
// empty value, 1,283 more steps behind it and three seconds left; then an undoable step with one
// short field, already allowed for the session
export const ToolConfirmationWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.column)).children(
		AgentConfirmPreview(h, {
			request: {
				label: "Refund requests for Northwind Industries Holdings — Customer Escalations",
				component: "Refunds",
				action: "ClickedRefund",
				description: "Refund an order to the customer's card, cancel its shipment and email the customer a receipt",
				target: [
					{ name: "id", value: "NWI-2026-000004471-REFUND" },
					{ name: "customer", value: aleksandra.name },
					{ name: "email", value: longEmail },
					{ name: "amount", value: "€1,284,999.99" },
					{ name: "reason", value: longTitle },
					{ name: "receipt", value: longUrl },
					{ name: "note", value: "يرجى إرسال الإيصال باللغة العربية" },
					{ name: "coupon", value: "" },
				],
				input: [{ name: "id", value: "NWI-2026-000004471-REFUND" }],
				reversible: false,
				more: 1_283,
			},
			timeLeft: 3_000,
		}),
		AgentConfirmPreview(h, {
			request: {
				label: "J",
				component: "Picker",
				action: "PickedOption",
				description: "Set the status",
				target: [{ name: "status", value: "🟢" }],
				input: [{ name: "status", value: "🔴" }],
				reversible: true,
			},
			remember: true,
		}),
	)

export const example = { title: "Worst case" }
