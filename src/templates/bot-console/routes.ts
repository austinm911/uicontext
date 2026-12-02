import { Route } from "@effect/ui"
import { Schema } from "effect"

// Every screen of the bot console has a URL. Build links with these helpers, never by hand. What the
// side panel shows is part of the URL, so a routine or an agent's memory can be linked to.
export const BotConsoleRoute = Route.union({
	/** the agent list; on a wide screen, the most recent conversation beside it */
	Home: Route.make("/"),
	Agent: Route.make("/agents/:agent", { params: { agent: Schema.String } }),
	Routine: Route.make("/agents/:agent/routines/:routine", { params: { agent: Schema.String, routine: Schema.String } }),
	Memory: Route.make("/agents/:agent/memory", { params: { agent: Schema.String } }),
	Skills: Route.make("/agents/:agent/skills", { params: { agent: Schema.String } }),
	New: Route.make("/new"),
	Plugins: Route.make("/plugins"),
	NotFound: Route.make("/*"),
})
export const pluginsHref = BotConsoleRoute.print(BotConsoleRoute.Plugins())
export type BotConsoleRoute = typeof BotConsoleRoute.Type

export const homeHref = BotConsoleRoute.print(BotConsoleRoute.Home())
export const newHref = BotConsoleRoute.print(BotConsoleRoute.New())
export const agentHref = (agent: string) => BotConsoleRoute.print(BotConsoleRoute.Agent({ params: { agent } }))
export const routineHref = (agent: string, routine: string) => BotConsoleRoute.print(BotConsoleRoute.Routine({ params: { agent, routine } }))
export const memoryHref = (agent: string) => BotConsoleRoute.print(BotConsoleRoute.Memory({ params: { agent } }))
export const skillsHref = (agent: string) => BotConsoleRoute.print(BotConsoleRoute.Skills({ params: { agent } }))

/** What the side panel shows. */
export const Panel = Schema.Union([
	Schema.TaggedStruct("Overview", {}),
	Schema.TaggedStruct("Routine", { routine: Schema.String }),
	Schema.TaggedStruct("Memory", {}),
	Schema.TaggedStruct("Skills", {}),
])
export type Panel = typeof Panel.Type

/** The panel a route opens, for an agent's routes. */
export const panelOf = (route: BotConsoleRoute): Panel =>
	route._tag === "Routine" ? { _tag: "Routine", routine: route.params.routine }
		: route._tag === "Memory" ? { _tag: "Memory" }
		: route._tag === "Skills" ? { _tag: "Skills" }
		: { _tag: "Overview" }
