import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Approval } from "../../../src/kit/Approval.ts"
import { sx } from "../../../src/Sx.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 30rem)" },
})

const Message = UiSchema.TaggedEnum({ ChoseRefund: { choice: Schema.String } })

export const RefundApproval = Html.component({
	name: "RefundApproval",
	model: Schema.Struct({ choice: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ choice: null }),
	update: { ChoseRefund: ($, { choice }) => $.evolve({ choice }) },
	view: (h, { choice }) =>
		h.div.attrs(sx(styles.frame)).children(
			Approval(h, {
				props: {
					id: "refund-4471",
					title: "Refund order #4471 to the customer's card",
					fields: [
						{ label: "Customer", value: "Grace Hopper" },
						{ label: "Amount", value: "$129.00" },
						{ label: "Reason", value: "Arrived damaged. Photo attached to the ticket.", kind: "long" },
					],
					digest: "refund:4471:12900",
					requester: { id: "scout", name: "Scout", agent: true },
					choices: [
						{ id: "deny", label: "Deny" },
						{ id: "allow", label: "Refund", primary: true },
					],
					canAnswer: true,
					expires: "Expires in 30 minutes",
					state: choice === null ? { _tag: "Pending" } : { _tag: "Answered", choice, by: "You", at: "just now" },
				},
				onEmit: { Chose: ({ choice }) => Message.ChoseRefund({ choice }) },
			}),
		),
})
