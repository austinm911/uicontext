import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { Approval } from "../../../../src/kit/Approval.ts"
import { type ConversationMessage, ConversationViewWithBodies } from "../../../../src/kit/Conversation.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 36rem)" },
})

const ada: Actor = { id: "ada", name: "Ada Lovelace", kind: "person" }
const scout: Actor = { id: "scout", name: "Scout", kind: "agent" }
const messages: ReadonlyArray<ConversationMessage> = [
	{ id: "m1", actor: ada, at: "2026-12-01T09:41:00Z", body: "Email the conference receipt to finance so they can expense it." },
	{ id: "m2", actor: scout, onBehalfOf: ada, at: "2026-12-01T09:42:00Z", body: "Found it in your inbox: the 2-day pass, **$749**. Here's the email I'll send." },
	{ id: "m3", actor: scout, onBehalfOf: ada, at: "2026-12-01T09:42:00Z", body: "" },
]

const Message = UiSchema.TaggedEnum({ ChoseSend: { choice: Schema.String } })

export const ConversationWithApproval = Html.component({
	name: "ConversationWithApproval",
	model: Schema.Struct({ choice: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ choice: null }),
	update: { ChoseSend: ($, { choice }) => $.evolve({ choice }) },
	view: (h, { choice }) =>
		h.div.attrs(sx(styles.frame)).children(
			ConversationViewWithBodies(h, {
				props: { label: "Expenses", me: ada.id, messages, timeZone: "UTC" },
				onEmit: { RequestedAction: () => undefined },
				// the agent's last message is an approval; the others render their text
				renderBody: (message) =>
					message.id !== "m3" ? undefined : Approval(h, {
						key: message.id,
						props: {
							id: "email-finance",
							title: "Send this email to finance@example.com",
							fields: [
								{ label: "Subject", value: "Conference pass receipt, $749" },
								{ label: "Attachment", value: "receipt-2026.pdf" },
							],
							digest: "email:finance@example.com:7f3a",
							actor: scout,
							choices: [
								{ id: "not-now", label: "Not now" },
								{ id: "send", label: "Send", primary: true },
							],
							can: ["answer"],
							timeZone: "UTC",
							state: choice === null ? { _tag: "Pending" } : { _tag: "Answered", choice, actor: ada, at: "2026-12-01T09:43:00Z" },
						},
						onEmit: { RequestedChoose: ({ choice }) => Message.ChoseSend({ choice }) },
					}),
			}),
		),
})

export const example = { title: "With an approval", description: "An agent asks before it acts, and the thread keeps the answer.", order: 1, uses: "approval" }
