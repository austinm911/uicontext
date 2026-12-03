import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { Rating } from "../../../../src/domain/Chat.ts"
import { type MessageAction, type ConversationMessage, ConversationView } from "../../../../src/kit/Conversation.ts"
import { sx } from "../../../../src/Sx.ts"

export const example = {
	title: "An AI chat",
	description: "Actions sit under the answer: Try again (with another model from its menu), a rating that asks what went wrong, and Read aloud. “‹ 2 / 2 ›” moves between versions, and the tool call it made shows above the reply.",
	order: 4,
}

const maya: Actor = { id: "maya", name: "Maya Chen", kind: "person" }
const assistant: Actor = { id: "assistant", name: "Assistant", kind: "agent" }

const versions = [
	"Postgres keeps the order of rows only when you ask for it: add `ORDER BY created_at` to the query.",
	"Without `ORDER BY`, Postgres returns rows in whatever order is cheapest. Sort explicitly:\n\n```sql\nselect * from invoices\nwhere account_id = $1\norder by created_at desc\nlimit 50;\n```\n\nAn index on `(account_id, created_at)` keeps it fast.",
]

const actions: ReadonlyArray<MessageAction> = [
	{ id: "copy", label: "Copy", consequential: false },
	{ id: "retry", label: "Try again", choices: [{ id: "quill-4-mini", label: "Quill 4 Mini" }, { id: "ember-pro", label: "Ember Pro" }] },
	{ id: "good", label: "Good answer" },
	{ id: "bad", label: "Bad answer" },
	{ id: "speak", label: "Read aloud", consequential: false },
]

const Message = UiSchema.TaggedEnum({
	RequestedMessageAction: { message: Schema.String, action: Schema.String, choice: Schema.optional(Schema.String) },
})

const styles = stylex.create({ frame: { inlineSize: "min(100%, 40rem)" } })

export const AssistantChat = Html.component({
	name: "AssistantChat",
	model: Schema.Struct({ version: Schema.Number, rating: Schema.NullOr(Rating) }),
	message: Message,
}).make({
	init: () => ({ version: 2, rating: null }),
	update: {
		RequestedMessageAction: ($, { action }) => {
			if (action === "previous-branch") return $.evolve({ version: 1 })
			if (action === "next-branch") return $.evolve({ version: 2 })
			if (action === "good" || action === "bad") return $.evolve({ rating: (r) => (r === action ? null : action) })
			return $.model
		},
	},
	view: (h, model) => {
		const messages: ReadonlyArray<ConversationMessage> = [
			{ id: "q", actor: maya, at: "2026-11-30T15:58:00Z", body: "Why does the invoices query return rows in a different order each time?", actions: [{ id: "edit", label: "Edit" }, { id: "copy", label: "Copy", consequential: false }] },
			{
				id: "a",
				actor: assistant,
				at: "2026-11-30T15:58:20Z",
				body: versions[model.version - 1]!,
				meta: "Quill 4",
				reasoning: { text: "Unordered SELECT. The planner picks the cheapest path, so the order changes with the plan.", seconds: 4 },
				steps: [{ id: "docs", title: "Read the Postgres docs on ORDER BY", status: "succeeded", duration: "0.8s" }],
				branch: { index: model.version, count: 2 },
				actions,
				...(model.rating === null ? {} : { feedback: model.rating }),
			},
		]
		return h.div.attrs(sx(styles.frame)).children(
			ConversationView(h, {
				props: { messages, me: maya.id, label: "Chat", actionsBelow: true },
				onEmit: { RequestedAction: ({ message, action, choice }) => Message.RequestedMessageAction({ message, action, ...(choice === undefined ? {} : { choice }) }) },
			}),
		)
	},
})
