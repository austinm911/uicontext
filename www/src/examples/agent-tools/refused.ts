import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { callTool, errorOf } from "../_shared/agent.ts"
import { SupportTicket } from "./ticket.ts"

export const example = {
	title: "What agents can't do",
	description:
		"Agents get a plain error, never an exception: an action the allow list leaves out, an input that doesn't fit, a change that changes nothing.",
	order: 2,
}

// The app allows status changes only: deleting stays with people.
const ALLOW = ["SupportTicket.PickedStatus"]
const ID = "ticket-refused"

const Attempt = Schema.Literals(["delete", "bad-input", "no-change"])

const Message = UiSchema.TaggedEnum({
	ClickedTry: { attempt: Attempt },
	CompletedTry: { attempt: Attempt, error: Schema.String },
})

const steps = {
	delete: { id: ID, action: "ClickedDelete", target: { subject: "Invoice PDF shows last month's address" } },
	"bad-input": { id: ID, action: "PickedStatus", input: { status: "Escalated" } },
	"no-change": { id: ID, action: "PickedStatus", input: { status: "Open" } },
} as const

const Try = Command.make("TryAsAgent", { args: { attempt: Attempt } }, ({ attempt }) =>
	callTool("page_act", { steps: [steps[attempt]] }, ALLOW).pipe(
		Effect.map((result) => Message.CompletedTry({ attempt, error: errorOf(result) ?? "It ran." })),
	),
)

const labels = {
	delete: "Delete the ticket",
	"bad-input": "Set status to “Escalated”",
	"no-change": "Set status to “Open” again",
} as const

const styles = stylex.create({
	frame: { display: "grid", gap: space.lg, inlineSize: "min(100%, 34rem)" },
	row: { display: "flex", flexWrap: "wrap", gap: space.sm },
	error: { margin: 0, fontSize: font.sm, color: color.muted, overflowWrap: "anywhere" },
	strong: { color: color.fg, fontWeight: 500 },
})

export const RefusedSteps = Html.component({
	name: "RefusedSteps",
	model: Schema.Struct({ attempt: Schema.NullOr(Attempt), error: Schema.String }),
	message: Message,
}).make({
	init: () => ({ attempt: null, error: "" }),
	update: {
		ClickedTry: ($, { attempt }) => $.evolve({ attempt, error: "" }).run(Try.make({ attempt })),
		CompletedTry: ($, { attempt, error }) => $.evolve({ attempt, error }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			SupportTicket(h, { props: { agentId: ID } }),
			h.div
				.attrs(sx(styles.row))
				.children(
					...Attempt.literals.map((attempt) =>
						Button(h, { size: "sm" })
							.key(attempt)
							.on("click", Message.ClickedTry({ attempt }))
							.children(labels[attempt]),
					),
				),
			h.p
				.attrs({ role: "status", ...sx(styles.error) })
				.children(
					model.attempt !== null &&
						model.error !== "" && [h.span.attrs(sx(styles.strong)).children(`${labels[model.attempt]}: `), model.error],
				),
		),
})
