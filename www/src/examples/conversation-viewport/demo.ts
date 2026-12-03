import { Subscription, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schedule, Schema, Stream as EffectStream } from "effect"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { ConversationViewport } from "../../../../src/kit/ConversationViewport.ts"
import { Stream } from "../../../../src/kit/Stream.ts"
import { Conversation, ConversationMessage } from "../../../../src/kit/Conversation.ts"
import { Button } from "../../../../src/Button.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "Following a reply",
	description: "The view follows the reply as it grows. Scroll up and it stays put, with Jump to latest; send a message and it jumps down.",
	order: 1,
}

const ada: Actor = { id: "ada", name: "Ada Lovelace", kind: "person" }
const scout: Actor = { id: "scout", name: "Scout", kind: "agent" }

const questions = [
	"What changed in checkout this week?",
	"Which of those touch tax?",
	"Who reviewed the VAT change?",
	"Did it ship behind a flag?",
	"How many EU invoices went out since?",
	"Draft a note to finance about the double VAT.",
]
const answers = [
	"Four changes merged: the wallet button, a retry for declined cards, VAT on invoices, and a new receipt email.",
	"One: **PAY-415** moved VAT into the invoice line items, and the old total still adds it.",
	"Mira Patel reviewed it on Tuesday. The tests cover line items, not the total.",
	"No. It went out to everyone with Tuesday's 5 PM deploy.",
	"1,284 EU invoices since the deploy. 212 of them were paid by card.",
]

const history: ReadonlyArray<ConversationMessage> = answers.flatMap((answer, i) => [
	{ id: `q${i}`, actor: ada, at: `2026-12-01T09:${String(10 + i * 4).padStart(2, "0")}:00Z`, body: questions[i]! },
	{ id: `a${i}`, actor: scout, at: `2026-12-01T09:${String(11 + i * 4).padStart(2, "0")}:00Z`, body: answer },
])

const REPLY = `Here's a draft:

> **Subject:** Double VAT on EU invoices since Tuesday
>
> Since Tuesday's 5 PM release, EU invoices have shown VAT twice in the total. 1,284 invoices are affected; 212 were paid by card and were overcharged by the VAT amount.
>
> We've found the cause and will ship a fix today. We'd like to refund the 212 card payments and reissue the other invoices. Can you confirm the refund approach before we start?

Want me to attach the list of invoices?`

const CHUNKS = REPLY.match(/[\s\S]{1,5}/gu) ?? []

const Message = UiSchema.TaggedEnum({
	ReceivedChunk: { index: Schema.Number },
	ClickedSendFollowUp: {},
	ClickedStop: {},
})

// Stands in for the model's stream.
const tokens = (run: number) =>
	Subscription.make("viewport-tokens", run, () =>
		EffectStream.fromIterable(CHUNKS.map((_, index) => index)).pipe(
			EffectStream.schedule(Schedule.spaced("60 millis")),
			EffectStream.map((index) => Message.ReceivedChunk({ index })),
		),
	)

const styles = stylex.create({
	frame: { display: "grid", gap: space.md, inlineSize: "min(100%, 38rem)" },
})

export const FollowingReply = Html.component({
	name: "FollowingReply",
	model: Schema.Struct({
		messages: Schema.Array(ConversationMessage),
		received: Schema.Number,
		streaming: Schema.Boolean,
		run: Schema.Number,
	}),
	message: Message,
}).make({
	init: () => ({
		messages: [...history, { id: "q5", actor: ada, at: "2026-12-01T09:31:00Z", body: questions[5]! }],
		received: 0,
		streaming: true,
		run: 1,
	}),
	subscriptions: ($) => ($.model.streaming ? [tokens($.model.run)] : []),
	update: {
		ReceivedChunk: ($, { index }) =>
			$.model.streaming ? $.evolve({ received: index + 1, streaming: index + 1 < CHUNKS.length }) : $.model,
		ClickedStop: ($) => $.evolve({ streaming: false }),
		// the reply so far joins the thread, then the follow-up, then a fresh reply starts
		ClickedSendFollowUp: ($) => {
			if ($.model.received === 0) return $.model
			const n = $.model.messages.length
			return $.evolve({
				messages: (all) => [
					...all,
					{ id: `r${n}`, actor: scout, at: "2026-12-01T09:32:00Z", body: CHUNKS.slice(0, $.model.received).join("") },
					{ id: `q${n + 1}`, actor: ada, at: "2026-12-01T09:33:00Z", body: "Yes, attach the list and send it to me first." },
				],
				received: 0,
				streaming: true,
				run: (r) => r + 1,
			})
		},
	},
	view: (h, model) => {
		const mine = model.messages.filter((m) => m.actor.id === ada.id).at(-1)?.id
		return h.div.attrs(sx(styles.frame)).children(
			ConversationViewport(h, {
				props: { label: "Conversation with Scout", maxHeight: 380, ...(mine === undefined ? {} : { latest: mine }) },
				slots: {
					content: Conversation(h, {
						messages: model.messages,
						me: ada.id,
						timeZone: "UTC",
						label: "Messages",
						pending: {
							actor: scout,
							children: [
								Stream(h, {
								key: `viewport-reply-${model.run}`,
								status: model.streaming ? (model.received === 0 ? "waiting" : "streaming") : "succeeded",
								text: CHUNKS.slice(0, model.received).join(""),
								onStop: Message.ClickedStop(),
								}),
							],
						},
					}),
				},
			}),
			// never disabled: focus stays on the button after a send
			Button(h, {})
				.on("click", Message.ClickedSendFollowUp())
				.children("Send “Yes, attach the list”"),
		)
	},
})
