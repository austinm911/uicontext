import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import * as Agent from "../../../../src/agent/Agent.ts"
import { Button } from "../../../../src/Button.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, radius, space } from "../../../../src/tokens.stylex.ts"

// A support ticket whose controls agents can use too. The contract sits next to the component:
// what agents read is derived from the Model, and each action is one of the ticket's own Messages,
// so an agent's step goes through the same `update` a click does.

export const Status = Schema.Literals(["Open", "Waiting on customer", "Solved"])

export const TicketMessage = UiSchema.TaggedEnum({
	PickedStatus: { status: Status },
	ClickedDelete: {},
})

export const TicketProps = Schema.Struct({ agentId: Schema.String })

const TicketModel = Schema.Struct({
	subject: Schema.String,
	customer: Schema.String,
	status: Status,
	deleted: Schema.Boolean,
})
type TicketModel = typeof TicketModel.Type

export const TicketAgent = Agent.contract({
	component: "SupportTicket",
	message: TicketMessage,
	id: (props: typeof TicketProps.Type) => props.agentId,
	label: (model: TicketModel) => `Ticket: ${model.subject}`,
	snapshot: {
		schema: Schema.Struct({ subject: Schema.String, customer: Schema.String, status: Status }),
		from: (model) => ({ subject: model.subject, customer: model.customer, status: model.status }),
	},
	choices: () => Status.literals.map((s) => ({ value: s, label: s })),
	actions: {
		PickedStatus: {
			description: "Set the ticket's status",
			enabled: (model) => !model.deleted,
			check: (model, _props, m: { readonly status: string }) =>
				model.status === m.status ? `The ticket is already ${m.status}.` : undefined,
		},
		ClickedDelete: {
			description: "Delete the ticket for good",
			enabled: (model) => !model.deleted,
			consequential: true,
			target: (model) => ({ subject: model.subject }),
		},
	},
})

const styles = stylex.create({
	card: {
		display: "grid",
		gap: space.sm,
		padding: space.lg,
		borderRadius: radius.lg,
		boxShadow: `inset 0 0 0 1px ${color.line}`,
		backgroundColor: color.panel,
	},
	subject: { margin: 0, fontSize: font.base, fontWeight: 600, color: color.fg },
	meta: { margin: 0, fontSize: font.sm, color: color.muted },
	row: { display: "flex", flexWrap: "wrap", gap: space.sm },
})

export const SupportTicket = Html.component({
	name: "SupportTicket",
	props: TicketProps,
	model: TicketModel,
	message: TicketMessage,
}).make({
	init: () => ({
		subject: "Invoice PDF shows last month's address",
		customer: "Halcyon Health",
		status: "Open" as const,
		deleted: false,
	}),
	subscriptions: ($) => [TicketAgent($)],
	update: {
		PickedStatus: ($, { status }) => $.evolve({ status }),
		ClickedDelete: ($) => $.evolve({ deleted: true }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.card)).children(
			h.p.attrs(sx(styles.subject)).children(model.subject),
			h.p.attrs(sx(styles.meta)).children(`${model.customer} · ${model.deleted ? "Deleted" : model.status}`),
			h.div
				.attrs({ role: "group", "aria-label": "Status", ...sx(styles.row) })
				.children(
					...Status.literals.map((status) =>
						Button(h, { size: "sm", tone: model.status === status ? "primary" : "neutral" })
							.key(status)
							.attrs({ "aria-pressed": model.status === status ? "true" : "false" })
							.disabled(model.deleted)
							.on("click", TicketMessage.PickedStatus({ status }))
							.children(status),
					),
				),
		),
})
