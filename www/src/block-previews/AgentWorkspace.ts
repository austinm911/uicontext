import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { AgentWorkspace } from "../../../src/blocks/AgentWorkspace.ts"
import type { Actor } from "../../../src/domain/Actor.ts"
import { ApprovalState } from "../../../src/Approval.ts"
import { ConversationMessage } from "../../../src/Conversation.ts"
import { only } from "../../../src/Emit.ts"

const agent: Actor = { id: "scout", name: "Scout", kind: "agent" }
const reader: Actor = { id: "maya", name: "Maya Chen", kind: "person" }
const messages: ReadonlyArray<ConversationMessage> = [
	{ id: "1", actor: reader, at: "2026-03-12T09:12:00", body: "Can you prepare the weekly support update?" },
	{ id: "2", actor: agent, at: "2026-03-12T09:13:00", body: "I’ve drafted the update using this week’s support tickets. The main theme is export reliability.\n\nI’m ready to share it with the support team once you approve." },
]
const Message = UiSchema.TaggedEnum({ Sent: { text: Schema.String }, Answered: { choice: Schema.String } })

export const AgentWorkspacePreview = Html.component({
	name: "AgentWorkspacePreview",
	model: Schema.Struct({ messages: Schema.Array(ConversationMessage), sequence: Schema.Number, state: ApprovalState }),
	message: Message,
}).make({
	init: () => ({ messages, sequence: 3, state: { _tag: "Pending" } }),
	update: {
		Sent: ($, { text }) => $.evolve({
			messages: (messages) => [...messages, { id: String($.model.sequence), actor: reader, at: "2026-03-12T09:14:00", body: text }],
			sequence: (sequence) => sequence + 1,
		}),
		Answered: ($, { choice }) => $.evolve({ state: { _tag: "Answered", choice, actor: reader, at: "2026-03-12T09:15:00" } }),
	},
	view: (h, { messages, state }) => AgentWorkspace(h, {
		props: {
			workspace: "Fieldwork / Support", title: "Weekly support update", messages, me: reader.id,
			approval: {
				id: "weekly-update", digest: "weekly-update:v1", actor: agent, title: "Post the weekly support update",
				fields: [{ label: "Channel", value: "#support" }, { label: "Draft", value: "This week’s trends, ticket volume, and next steps." }],
				choices: [{ id: "publish", label: "Approve", primary: true }, { id: "decline", label: "Decline" }],
				can: ["answer"], state,
			},
		},
		onEmit: only({ RequestedSend: ({ text }) => Message.Sent({ text }), RequestedAnswer: ({ choice }) => Message.Answered({ choice }) }),
	}),
})
