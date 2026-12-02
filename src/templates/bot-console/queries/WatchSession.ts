import { Query } from "@effect/ui"
import { Schema } from "effect"
import { AgentNotFound, Session } from "../domain/Agent.ts"
import { Agents } from "../services/Agents.ts"

/** An agent's conversation and computer, live: every message, card and frame as it happens. */
export class WatchSession extends Query.StreamService<WatchSession>()("bot-console/WatchSession", {
	args: { agent: Schema.String },
	success: Session,
	error: AgentNotFound,
}) {
	static readonly layer = this.toLayer(Agents.useSync((agents) => ({ agent }) => agents.session(agent)))
}
