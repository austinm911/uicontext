import { Query } from "effect/ui"
import { Schema } from "effect"
import { ChannelDetail, ChannelNotFound, MessagesTag } from "../domain/Team.ts"
import { Unreachable } from "../../shared/sample.ts"
import { Team } from "../services/Team.ts"

/** One channel: its messages, the approvals they hold, and the number its next message takes. */
export class GetChannel extends Query.Service<GetChannel>()("team-assistant/GetChannel", {
	args: { id: Schema.String },
	success: ChannelDetail,
	error: Schema.Union([ChannelNotFound, Unreachable]),
	staleTime: "30 seconds",
	tags: [MessagesTag],
}) {
	static readonly layer = this.toLayer(Team.useSync((team) => ({ id }) => team.channel(id)))
}
