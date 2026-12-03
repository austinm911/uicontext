import { Query } from "@effect/ui"
import { ActivityTag, MessagesTag, MeTag, SavedTag, ScheduledTag, Workspace, WorkspaceTag } from "../domain/Chat.ts"
import { Chat } from "../services/Chat.ts"

/** The sidebar, the rail's counts, the people, and the call going on. */
export class GetWorkspace extends Query.Service<GetWorkspace>()("team-chat/GetWorkspace", {
	success: Workspace,
	staleTime: "30 seconds",
	tags: [WorkspaceTag, MessagesTag, MeTag, ActivityTag, ScheduledTag, SavedTag],
}) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => () => chat.workspace))
}
