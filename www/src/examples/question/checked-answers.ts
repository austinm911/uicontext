import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { Ask } from "../../../../src/Ask.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.xl, inlineSize: "min(100%, 32rem)" },
})

const juno: Actor = { id: "juno", name: "Juno", kind: "agent" }
const lena: Actor = { id: "lena", name: "Lena Fischer", kind: "person" }

const Message = UiSchema.TaggedEnum({
	AnsweredBudget: { value: Schema.String, request: Schema.String },
	AnsweredEmail: { value: Schema.String, request: Schema.String },
	AnsweredNote: { value: Schema.String, request: Schema.String },
})

export const CheckedAnswers = Html.component({
	name: "CheckedAnswers",
	model: Schema.Struct({
		budget: Schema.NullOr(Schema.String),
		email: Schema.NullOr(Outcome),
		note: Schema.NullOr(Schema.String),
	}),
	message: Message,
}).make({
	init: () => ({ budget: null, email: null, note: null }),
	update: {
		AnsweredBudget: ($, { value }) => $.evolve({ budget: value }),
		// the app checks what the card can't: whether the address is on the guest list
		AnsweredEmail: ($, { value, request }) =>
			$.evolve({
				email: value.endsWith("@halcyonhealth.example")
					? { _tag: "Accepted", request }
					: { _tag: "Refused", request, reason: `${value} isn't on the Halcyon Health guest list. Use their company address.` },
			}),
		AnsweredNote: ($, { value }) => $.evolve({ note: value }),
	},
	view: (h, { budget, email, note }) =>
		h.div.attrs(sx(styles.stack)).children(
			Ask(h, {
				key: "budget",
				props: {
					id: "dinner-budget",
					actor: juno,
					question: "What's the most I should spend on the team dinner?",
					detail: "Eight people on Thursday. The two places with tables left start at 45 per person.",
					input: { kind: "number", min: 360, max: 2000, unit: "EUR", placeholder: "600" },
					answer: budget === null ? null : { value: `${budget} EUR`, actor: lena },
					can: ["answer"],
				},
				onEmit: { RequestedAnswer: ({ value, request }) => Message.AnsweredBudget({ value, request }) },
			}),
			Ask(h, {
				key: "email",
				props: {
					id: "guest-email",
					actor: juno,
					question: "Which address should the calendar invite go to?",
					detail: "Dr. Osei from Halcyon Health is joining the review.",
					input: { kind: "email", placeholder: "name@halcyonhealth.example" },
					answer: email?._tag === "Accepted" ? { value: "Invite sent", actor: lena } : null,
					can: ["answer"],
					outcome: email,
				},
				onEmit: { RequestedAnswer: ({ value, request }) => Message.AnsweredEmail({ value, request }) },
			}),
			Ask(h, {
				key: "note",
				props: {
					id: "decline-note",
					actor: juno,
					question: "What should I tell the vendor about declining their offer?",
					input: { kind: "long", minLength: 20, maxLength: 400, placeholder: "A sentence or two, in your words" },
					answer: note === null ? null : { value: note, actor: lena },
					can: ["answer"],
				},
				onEmit: { RequestedAnswer: ({ value, request }) => Message.AnsweredNote({ value, request }) },
			}),
		),
})

export const example = {
	title: "Checked answers",
	description: "A number in range, an email the app refuses with a reason, and a longer note with a length limit. Try sending each one empty or wrong.",
	order: 1,
}
