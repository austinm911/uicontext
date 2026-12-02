import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import * as Agent from "../../../../src/agent/Agent.ts"
import { AgentConfirm } from "../../../../src/agent/AgentConfirm.ts"
import { Button } from "../../../../src/Button.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { callTool, outcomeOf } from "../_shared/agent.ts"

export const example = {
	title: "A refund that can't be undone",
	description: "The agent asks to refund an order. Nothing happens until a person allows it; Deny, Escape or no answer refuses it.",
	order: 1,
}

const Refund = Schema.Struct({ id: Schema.String, customer: Schema.String, amount: Schema.String, refunded: Schema.Boolean })

const Message = UiSchema.TaggedEnum({
	ClickedRefund: { id: Schema.String },
	ClickedAskAgent: {},
	CompletedAskAgent: { outcome: Schema.String },
})

type Model = { readonly refunds: ReadonlyArray<typeof Refund.Type>; readonly outcome: string }

// The refunds list tells agents what it shows and what they may do: the same refund a person clicks.
const RefundsAgent = Agent.contract({
	component: "Refunds",
	message: Message,
	id: () => "refunds-4471",
	label: () => "Refund requests",
	snapshot: { schema: Schema.Struct({ refunds: Schema.Array(Refund) }), from: (model: Model) => ({ refunds: model.refunds }) },
	actions: {
		ClickedRefund: {
			description: "Refund an order to the customer's card",
			consequential: true,
			check: (model, _props, m: { readonly id: string }) =>
				model.refunds.some((r) => r.id === m.id && !r.refunded) ? undefined : `Order ${m.id} has no open refund.`,
			targetOf: (model, _props, m: { readonly id: string }) => model.refunds.find((r) => r.id === m.id) ?? null,
		},
	},
})

// What a browser agent would send: refund #4471, naming the refund as it saw it.
const AskAgent = Command.make("AskAgentToRefund", { args: { target: Refund } }, ({ target }) =>
	callTool("page_act", { steps: [{ id: "refunds-4471", action: "ClickedRefund", input: { id: target.id }, target }] }, [
		"Refunds.*",
	]).pipe(
		Effect.map((result) =>
			Message.CompletedAskAgent({
				outcome: outcomeOf(result, { done: `Refunded ${target.amount} to ${target.customer}.`, denied: "Denied. Nothing was refunded." }),
			}),
		),
	),
)

const styles = stylex.create({
	frame: { display: "grid", gap: space.lg, inlineSize: "min(100%, 30rem)" },
	row: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.md },
	order: { flexGrow: 1, flexShrink: 1, flexBasis: "12rem", margin: 0, fontSize: font.base, color: color.fg },
	muted: { color: color.muted },
	outcome: { margin: 0, minBlockSize: "1.5em", fontSize: font.sm, color: color.muted },
})

export const RefundRequests = Html.component({
	name: "RefundRequests",
	model: Schema.Struct({ refunds: Schema.Array(Refund), outcome: Schema.String }),
	message: Message,
}).make({
	init: () => ({
		refunds: [{ id: "4471", customer: "Maya Okafor", amount: "$248.00", refunded: false }],
		outcome: "",
	}),
	subscriptions: ($) => [RefundsAgent($)],
	update: {
		ClickedRefund: ($, { id }) => $.evolve({ refunds: (all) => all.map((r) => (r.id === id ? { ...r, refunded: true } : r)) }),
		ClickedAskAgent: ($) => {
			const target = $.model.refunds[0]!
			return $.evolve({ outcome: "Waiting for your answer…" }).run(AskAgent.make({ target }))
		},
		CompletedAskAgent: ($, { outcome }) => $.evolve({ outcome }),
	},
	view: (h, model) => {
		const refund = model.refunds[0]!
		return h.div.attrs(sx(styles.frame)).children(
			h.div.attrs(sx(styles.row)).children(
				h.p.attrs(sx(styles.order)).children(
					`Order #${refund.id} · ${refund.customer} · ${refund.amount}`,
					refund.refunded && h.span.attrs(sx(styles.muted)).children(" · Refunded"),
				),
				Button(h, {})
					.disabled(refund.refunded)
					.on("click", Message.ClickedAskAgent())
					.children(refund.refunded ? "Refunded" : "Ask the agent to refund it"),
			),
			h.p.attrs({ role: "status", ...sx(styles.outcome) }).children(model.outcome),
			// once per app; a second one stays quiet while the first is mounted
			AgentConfirm(h, {}),
		)
	},
})
