import { Command, Component, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Approval } from "../../../kit/Approval.ts"
import { Empty, Skeleton } from "../../../kit/States.ts"
import { sx } from "../../../Sx.ts"
import { color, font, space } from "../../../tokens.stylex.ts"
import { AgendaTag, assistant, ProposalsTag } from "../domain/Assistant.ts"
import { ListProposals } from "../queries/ListProposals.ts"
import { Assistant, AssistantLive } from "../services/Assistant.ts"

// The assistant's proposals as approval cards: each shows exactly what will run, and a decision
// names the proposal's digest, so it can't land on a changed one. Today shows the first one waiting;
// the approvals page shows them all.

const Target = Schema.Struct({ id: Schema.String, digest: Schema.String, choice: Schema.String })

export const ProposalsMessage = UiSchema.TaggedEnum({
	ChoseApproval: Target.fields,
	SucceededAnswerProposal: { id: Schema.String },
	FailedAnswerProposal: { id: Schema.String, reason: Schema.String },
})

/** Records the person's decision; an approved move changes the calendar too. */
export class AnswerProposal extends Command.Service<AnswerProposal>()("personal-assistant/AnswerProposal", {
	args: { ...Target.fields, at: Schema.String },
	success: ProposalsMessage,
	invalidates: () => [ProposalsTag, AgendaTag],
}) {
	static readonly layer = this.toLayer(Assistant.useSync((service) => (answer) =>
		service.answer(answer).pipe(Effect.match({
			onSuccess: ({ id }) => ProposalsMessage.SucceededAnswerProposal({ id }),
			onFailure: ({ reason }) => ProposalsMessage.FailedAnswerProposal({ id: answer.id, reason }),
		}))))
}

const styles = stylex.create({
	list: { display: "grid", gap: space.lg, minWidth: 0 },
	error: { margin: 0, color: color.danger, fontSize: font.sm },
})

export const ProposalsNoDeps = Html.component({
	name: "Proposals",
	props: Schema.Struct({
		now: Schema.String,
		/** show only the first proposal still waiting (Today's card) */
		first: Schema.Boolean,
		/** where the cards are, so their agent ids stay unique on the page: "today", "approvals" */
		place: Schema.String,
	}),
	model: Schema.Struct({ answering: Schema.NullOr(Target), error: Schema.NullOr(Schema.String) }),
	message: ProposalsMessage,
	queries: { proposals: { query: ListProposals, args: () => ({}) } },
	restore: () => ({ answering: null, error: null }),
}).make({
	init: () => ({ answering: null, error: null }),
	update: {
		ChoseApproval: ($, target) => $.model.answering !== null ? $.model
			: $.evolve({ answering: target, error: null })
				.run(AnswerProposal.make({ ...target, at: $.props.now }).pipe(Command.afterRefetch("3 seconds"))),
		SucceededAnswerProposal: ($) => $.evolve({ answering: null }),
		FailedAnswerProposal: ($, { reason }) => $.evolve({ answering: null, error: reason }),
	},
	view: (h, model) => {
		const result = h.queries.proposals
		if (!AsyncResult.isSuccess(result)) return Skeleton(h, { label: "Loading approvals", shape: "block" })
		const all = result.value
		const shown = h.props.first ? all.filter((p) => p.state._tag === "Pending").slice(0, 1) : all
		return h.div.attrs({ "aria-label": "Approval queue", role: "group", ...sx(styles.list) }).children(
			model.error !== null && h.p.attrs({ role: "alert", ...sx(styles.error) }).children(model.error),
			shown.length === 0 && Empty(h, { title: "Nothing waiting on you", hint: "When Lumen wants to send, move or change something, it asks here first." }),
			shown.map((proposal) => Approval(h, {
				key: proposal.id,
				props: {
					id: `${h.props.place}:${proposal.id}`, title: proposal.title, fields: proposal.fields, choices: proposal.choices, digest: proposal.digest,
					actor: assistant, state: proposal.state, can: model.answering === null ? ["answer"] : [],
					whoMayAnswer: model.answering?.id === proposal.id ? "Recording your decision…" : undefined,
				},
				onEmit: { Chose: ({ choice }) => ProposalsMessage.ChoseApproval({ id: proposal.id, digest: proposal.digest, choice }) },
			})),
		)
	},
})

export const Proposals = ProposalsNoDeps.pipe(Component.provide(Layer.mergeAll(ListProposals.layer, AnswerProposal.layer).pipe(Layer.provide(AssistantLive))))
