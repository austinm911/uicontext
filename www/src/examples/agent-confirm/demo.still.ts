import type { Html } from "@effect/ui/html"
import { AgentConfirmPreview } from "../../../../src/agent/AgentConfirm.ts"

// The dialog the demo opens, drawn at rest under its trigger.
export const RefundConfirmStill = <M>(h: Html.H<M>) =>
	AgentConfirmPreview(h, {
		request: {
			label: "Refund requests",
			component: "Refunds",
			action: "ClickedRefund",
			description: "Refund an order to the customer's card",
			target: [
				{ name: "id", value: "4471" },
				{ name: "customer", value: "Maya Okafor" },
				{ name: "amount", value: "$248.00" },
			],
			input: [{ name: "id", value: "4471" }],
			reversible: false,
		},
		timeLeft: 112_000,
	})
