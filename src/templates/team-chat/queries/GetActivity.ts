import { Query } from "@effect/ui"
import { Activity, ActivityTag, MessagesTag } from "../domain/Chat.ts"
import { Chat } from "../services/Chat.ts"

/** Mentions, thread replies and reactions aimed at the reader. */
export class GetActivity extends Query.Service<GetActivity>()("team-chat/GetActivity", {
	success: Activity,
	staleTime: "30 seconds",
	tags: [ActivityTag, MessagesTag],
}) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => () => chat.activity))
}
