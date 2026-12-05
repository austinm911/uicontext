import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { Ask } from "../../../../src/kit/Ask.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 32rem)" },
})

const forge: Actor = { id: "forge", name: "Forge", kind: "agent" }
const ada: Actor = { id: "ada", name: "Ada Lovelace", kind: "person" }

const Message = UiSchema.TaggedEnum({
	AnsweredDatabase: { value: Schema.String, request: Schema.String },
	DeliveredAnswer: { value: Schema.String, request: Schema.String },
})

// stands in for the agent's server: it takes a moment, then has the answer
const DeliverAnswer = Command.make("Example.DeliverAnswer", { args: { value: Schema.String, request: Schema.String } }, (args) =>
	Effect.sleep("700 millis").pipe(Effect.as(Message.DeliveredAnswer(args))))

export const MigrationQuestion = Html.component({
	name: "MigrationQuestion",
	model: Schema.Struct({ outcome: Schema.NullOr(Outcome), answer: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ outcome: null, answer: null }),
	update: {
		AnsweredDatabase: ($, { value, request }) =>
			$.evolve({ outcome: { _tag: "Pending", request } }).run(DeliverAnswer.make({ value, request })),
		DeliveredAnswer: ($, { value, request }) => $.evolve({ outcome: { _tag: "Accepted", request }, answer: value }),
	},
	view: (h, { outcome, answer }) =>
		h.div.attrs(sx(styles.frame)).children(
			Ask(h, {
				props: {
					id: "migration-db",
					actor: forge,
					question: "Which database should I run the migration against?",
					detail: "It adds a NOT NULL column to orders, which has 2.1M rows. I'll stop after it and show you the plan.",
					options: [
						{ value: "local", label: "Local database", description: "Fast, and safe to throw away." },
						{ value: "staging", label: "Staging", description: "A copy of production from last night." },
					],
					other: "Use another database…",
					input: { placeholder: "db.internal:5432", pattern: "[A-Za-z0-9.-]+:[0-9]{2,5}", message: "Enter a host and port, like db.internal:5432." },
					answer: answer === null ? null : { value: answer, actor: ada },
					expires: "Forge waits up to 30 minutes",
					can: ["answer"],
					outcome,
				},
				onEmit: { RequestedAnswer: ({ value, request }) => Message.AnsweredDatabase({ value, request }) },
			}),
		),
})

export const example = { title: "A coding agent asks" }
