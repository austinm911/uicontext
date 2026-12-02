import { Route } from "@effect/ui"
import { Schema } from "effect"

// Every screen of the bot console has a URL. Build links with `BotConsoleRoute.print`, never by hand.
export const BotConsoleRoute = Route.union({
	/** the primary bot's chat */
	Home: Route.make("/"),
	Chat: Route.make("/bots/:bot", { params: { bot: Schema.String } }),
	Skills: Route.make("/bots/:bot/skills", { params: { bot: Schema.String } }),
	Routines: Route.make("/bots/:bot/routines", { params: { bot: Schema.String } }),
	Memory: Route.make("/bots/:bot/memory", { params: { bot: Schema.String } }),
	MemoryImport: Route.make("/bots/:bot/memory/import", { params: { bot: Schema.String } }),
	Settings: Route.make("/bots/:bot/settings", { params: { bot: Schema.String } }),
	NotFound: Route.make("/*"),
})
export type BotConsoleRoute = typeof BotConsoleRoute.Type

export type BotPage = Exclude<BotConsoleRoute["_tag"], "Home" | "NotFound">

/** The link to one of a bot's pages. */
export const botHref = (page: BotPage, bot: string) => BotConsoleRoute.print(BotConsoleRoute[page]({ params: { bot } }))
