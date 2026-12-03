import { Query } from "@effect/ui"
import { Schema } from "effect"
import { MessagesTag, SavedItem, SavedTag } from "../domain/Chat.ts"
import { Chat } from "../services/Chat.ts"

/** What the reader saved for later, with its reminders, newest first. */
export class GetSaved extends Query.Service<GetSaved>()("team-chat/GetSaved", {
	success: Schema.Array(SavedItem),
	staleTime: "30 seconds",
	tags: [SavedTag, MessagesTag],
}) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => () => chat.saved))
}
