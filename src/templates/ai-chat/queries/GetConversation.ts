import { Query } from "@effect/ui"
import { Schema } from "effect"
import { ChatNotFound, ChatsTag, Conversation } from "../domain/Chat.ts"
import { Chats } from "../services/Chats.ts"

/** One chat: every message and version, which versions show, its model and its shared link. */
export class GetConversation extends Query.Service<GetConversation>()("ai-chat/GetConversation", {
	args: { id: Schema.String },
	success: Conversation,
	error: ChatNotFound,
	staleTime: "30 seconds",
	tags: [ChatsTag],
}) {
	static readonly layer = this.toLayer(Chats.useSync((chats) => ({ id }) => chats.conversation(id)))
}
