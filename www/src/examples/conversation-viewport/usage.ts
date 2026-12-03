import type { Html } from "@effect/ui/html"
import { ConversationViewport } from "../../../../src/kit/ConversationViewport.ts"
import { Conversation, type ConversationMessage } from "../../../../src/kit/Conversation.ts"

// Put the transcript in the `content` slot and keep the composer outside the scroll area.
// `latest` is the id of the reader's own newest message: when it changes, the view jumps down.
export const Transcript = <M>(h: Html.H<M>, messages: ReadonlyArray<ConversationMessage>, me: string) =>
	ConversationViewport(h, {
		props: {
			label: "Conversation with Scout",
			maxHeight: 480,
			latest: messages.filter((m) => m.actor.id === me).at(-1)?.id,
		},
		slots: { content: Conversation(h, { messages, me }) },
	})
