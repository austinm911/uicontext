import { Query } from "@effect/ui"
import { Schema } from "effect"
import { Bot, BotsTag } from "../domain/Bot.ts"
import { Bots } from "../services/Bots.ts"

/** Every bot in the workspace, in sidebar order. */
export class ListBots extends Query.Service<ListBots>()("bot-console/ListBots", {
	success: Schema.Array(Bot),
	staleTime: "30 seconds",
	tags: [BotsTag],
}) {
	static readonly layer = this.toLayer(Bots.useSync((bots) => () => bots.list))
}
