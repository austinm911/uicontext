import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import type { Actor } from "../../../src/domain/Actor.ts"
import { Outcome } from "../../../src/domain/Outcome.ts"
import { Composer } from "../../../src/kit/Composer.ts"
import { Thread, ThreadMessage } from "../../../src/kit/Thread.ts"
import { sx } from "../../../src/Sx.ts"

const styles = stylex.create({
	frame: { display: "grid", gap: 20, inlineSize: "min(100%, 36rem)" },
})

const me: Actor = { id: "ada", name: "Ada Lovelace", kind: "person" }

const Message = UiSchema.TaggedEnum({
	SentMessage: { text: Schema.String, request: Schema.optional(Schema.String) },
})

export const AskAgent = Html.component({
	name: "AskAgent",
	model: Schema.Struct({ sent: Schema.Array(ThreadMessage), outcome: Schema.NullOr(Outcome) }),
	message: Message,
}).make({
	init: () => ({ sent: [], outcome: null }),
	update: {
		// The app accepts the message: the composer clears its draft once `outcome` names the request
		SentMessage: ($, { text, request }) =>
			$.evolve({
				sent: (sent) => [...sent, { id: `m${sent.length + 1}`, actor: me, at: new Date().toISOString(), body: text }],
				outcome: request === undefined ? null : { _tag: "Accepted", request },
			}),
	},
	view: (h, { sent, outcome }) =>
		h.div.attrs(sx(styles.frame)).children(
			sent.length > 0 && Thread(h, { messages: sent, me: me.id, label: "Sent messages" }),
			Composer(h, {
				props: {
					label: "Message Scout",
					placeholder: "Ask Scout to triage, draft or look something up…",
					modes: [
						{ id: "agent", label: "Agent" },
						{ id: "ask", label: "Ask" },
					],
					attachments: true,
					outcome,
				},
				onEmit: {
					Sent: ({ text, request }) => Message.SentMessage({ text, request }),
					Attached: () => undefined,
				},
			}),
		),
})
