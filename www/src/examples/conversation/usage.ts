import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ConversationView } from "../../../../src/kit/Conversation.ts"
import type { ConversationMessage } from "../../../../src/kit/Conversation.ts"

const Message = UiSchema.TaggedEnum({ RequestedMessageAction: { message: Schema.String, action: Schema.String } })

export const IssueConversation = (h: Html.H<typeof Message.Type>, messages: ReadonlyArray<ConversationMessage>) =>
	ConversationView(h, {
		props: {
			label: "Discussion",
			messages, // each with an actor, an ISO `at`, a Markdown body and its `actions`
			me: "ada",
		},
		onEmit: { RequestedAction: ({ message, action }) => Message.RequestedMessageAction({ message, action }) },
	})
