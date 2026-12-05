import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import type { Actor } from "../../../../src/domain/Actor.ts"
import type { Outcome } from "../../../../src/domain/Outcome.ts"
import { Ask } from "../../../../src/kit/Ask.ts"

const scout: Actor = { id: "scout", name: "Scout", kind: "agent" }

const Message = UiSchema.TaggedEnum({ AnsweredOwner: { value: Schema.String, request: Schema.String } })

export const OwnerQuestion = (h: Html.H<typeof Message.Type>, outcome: Outcome | null) =>
	Ask(h, {
		props: {
			id: "owner",
			actor: scout,
			question: "Who should own PAY-412 while Ben is out?",
			options: [
				{ value: "mira", label: "Mira Patel" },
				{ value: "queue", label: "Leave it in the Payments queue" },
			],
			can: ["answer"],
			outcome,
		},
		// send the answer to the agent, then pass back an Outcome with the same request
		onEmit: { RequestedAnswer: ({ value, request }) => Message.AnsweredOwner({ value, request }) },
	})
