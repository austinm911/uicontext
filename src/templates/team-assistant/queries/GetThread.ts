import { Query } from "effect/ui"
import { Schema } from "effect"
import { ChannelNotFound, MessagesTag, ThreadDetail } from "../domain/Team.ts"
import { Unreachable } from "../../shared/sample.ts"
import { Team } from "../services/Team.ts"

/** A thread: the message that started it and its replies. */
export class GetThread extends Query.Service<GetThread>()("team-assistant/GetThread", {
	args: { channel: Schema.String, parent: Schema.String },
	success: ThreadDetail,
	error: Schema.Union([ChannelNotFound, Unreachable]),
	staleTime: "30 seconds",
	tags: [MessagesTag],
}) {
	static readonly layer = this.toLayer(Team.useSync((team) => ({ channel, parent }) => team.thread(channel, parent)))
}
