import { Query } from "effect/ui"
import { Schema } from "effect"
import { ChannelInfo, ChannelsTag } from "../domain/Team.ts"
import { Unreachable } from "../../shared/sample.ts"
import { Team } from "../services/Team.ts"

/** The team's channels, in sidebar order. */
export class ListChannels extends Query.Service<ListChannels>()("team-assistant/ListChannels", {
	success: Schema.Array(ChannelInfo),
	error: Unreachable,
	staleTime: "5 minutes",
	tags: [ChannelsTag],
}) {
	static readonly layer = this.toLayer(Team.useSync((team) => () => team.channels))
}
