import { Query } from "@effect/ui"
import { Schema } from "effect"
import { BotNotFound, BotsTag, Permissions } from "../domain/Bot.ts"
import { Bots } from "../services/Bots.ts"

/** What a bot may do on its own. */
export class GetPermissions extends Query.Service<GetPermissions>()("bot-console/GetPermissions", {
	args: { bot: Schema.String },
	success: Permissions,
	error: BotNotFound,
	staleTime: "30 seconds",
	tags: [BotsTag],
}) {
	static readonly layer = this.toLayer(Bots.useSync((bots) => ({ bot }) => bots.permissions(bot)))
}
