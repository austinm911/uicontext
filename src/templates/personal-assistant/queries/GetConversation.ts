import { Query } from "@effect/ui"
import { Schema } from "effect"
import { ThreadMessage } from "../../../kit/Thread.ts"
import { ConversationTag } from "../domain/Assistant.ts"
import { Assistant } from "../services/Assistant.ts"

/** The person's conversation with the assistant, oldest first. */
export class GetConversation extends Query.Service<GetConversation>()("personal-assistant/GetConversation", {
	success: Schema.Array(ThreadMessage),
	staleTime: "30 seconds",
	tags: [ConversationTag],
}) {
	static readonly layer = this.toLayer(Assistant.useSync((assistant) => () => assistant.conversation))
}
