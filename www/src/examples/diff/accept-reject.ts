import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { computeDiff, Decision, Diff } from "../../../../src/kit/Diff.ts"
import { sx } from "../../../../src/Sx.ts"
import { checkoutAfter, checkoutBefore } from "./checkout.ts"

// An agent's proposed edit, reviewed change by change. The app keeps the decisions; Accept all and
// Reject all decide every change at once.

const styles = stylex.create({ wide: { inlineSize: "100%", maxInlineSize: 880 } })

const Message = UiSchema.TaggedEnum({
	Decided: { hunk: Schema.String, decision: Decision },
	DecidedAll: { decision: Decision },
})

export const ProposedEdit = Html.component({
	name: "ProposedEdit",
	model: Schema.Struct({ decisions: Schema.Record(Schema.String, Decision) }),
	message: Message,
}).make({
	init: () => ({ decisions: {} }),
	update: {
		Decided: ($, { hunk, decision }) => $.evolve({ decisions: (d) => ({ ...d, [hunk]: decision }) }),
		// every change gets the same decision, keyed as the diff keys them
		DecidedAll: ($, { decision }) =>
			$.evolve({ decisions: Object.fromEntries(computeDiff(checkoutBefore, checkoutAfter, 2).hunks.map((hunk) => [hunk.key, decision])) }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wide)).children(
			Diff(h, {
				props: {
					id: "proposed-checkout",
					agentId: "diff-proposed",
					title: "src/billing/checkout.ts",
					before: checkoutBefore,
					after: checkoutAfter,
					perHunk: true,
					context: 2,
					decisions: model.decisions,
				},
				onEmit: {
					RequestedDecide: ({ hunk, decision }) => Message.Decided({ hunk, decision }),
					RequestedDecideAll: ({ decision }) => Message.DecidedAll({ decision }),
					RequestedComment: () => undefined,
					RequestedOpenComment: () => undefined,
				},
			}),
		),
})

export const example = {
	title: "Accept or reject each change",
	description: "With `perHunk`, each change has Accept and Reject; the app keeps the `decisions` and a rejected change dims.",
	order: 1,
}
