import { Query } from "@effect/ui"
import { Schema } from "effect"
import { BotNotFound, Session } from "../domain/Bot.ts"
import { Bots } from "../services/Bots.ts"

/** A bot's conversation and computer, live: every step, frame and token as it happens. */
export class WatchSession extends Query.StreamService<WatchSession>()("bot-console/WatchSession", {
	args: { bot: Schema.String },
	success: Session,
	error: BotNotFound,
}) {
	static readonly layer = this.toLayer(Bots.useSync((bots) => ({ bot }) => bots.session(bot)))
}
