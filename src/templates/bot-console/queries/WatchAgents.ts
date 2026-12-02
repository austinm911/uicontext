import { Query } from "@effect/ui"
import { Schema } from "effect"
import { Agent } from "../domain/Agent.ts"
import { Agents } from "../services/Agents.ts"

/** Every agent, newest activity first, live: each status line and face as it changes. */
export class WatchAgents extends Query.StreamService<WatchAgents>()("bot-console/WatchAgents", {
	success: Schema.Array(Agent),
}) {
	static readonly layer = this.toLayer(Agents.useSync((agents) => () => agents.agents))
}
