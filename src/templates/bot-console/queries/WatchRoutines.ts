import { Query } from "@effect/ui"
import { Schema } from "effect"
import { Routine } from "../domain/Agent.ts"
import { Agents } from "../services/Agents.ts"

/** An agent's routines, live: one made from the chat shows up at once. */
export class WatchRoutines extends Query.StreamService<WatchRoutines>()("bot-console/WatchRoutines", {
	args: { agent: Schema.String },
	success: Schema.Array(Routine),
}) {
	static readonly layer = this.toLayer(Agents.useSync((agents) => ({ agent }) => agents.routines(agent)))
}
