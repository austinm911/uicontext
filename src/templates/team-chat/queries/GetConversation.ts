import { Query } from "effect/ui"
import { Schema } from "effect"
import { ConversationDetail, ConversationNotFound, MessagesTag, WorkspaceTag } from "../domain/Chat.ts"
import { Chat } from "../services/Chat.ts"
import { Unreachable } from "../../shared/sample.ts"

/** A conversation's newest `limit` messages, what the reader last read, and their settings for it. */
export class GetConversation extends Query.Service<GetConversation>()("team-chat/GetConversation", {
	args: { id: Schema.String, limit: Schema.Number },
	success: ConversationDetail,
	error: Schema.Union([ConversationNotFound, Unreachable]),
	staleTime: "30 seconds",
	tags: [MessagesTag, WorkspaceTag],
}) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => ({ id, limit }) => chat.conversation(id, limit)))
}
