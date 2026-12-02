import { Query } from "@effect/ui"
import { Schema } from "effect"
import { Routine, RoutinesTag } from "../domain/Bot.ts"
import { Bots } from "../services/Bots.ts"

/** A bot's routines: what it does on a schedule or a trigger. */
export class ListRoutines extends Query.Service<ListRoutines>()("bot-console/ListRoutines", {
	args: { bot: Schema.String },
	success: Schema.Array(Routine),
	staleTime: "30 seconds",
	tags: [RoutinesTag],
}) {
	static readonly layer = this.toLayer(Bots.useSync((bots) => ({ bot }) => bots.routines(bot)))
}
