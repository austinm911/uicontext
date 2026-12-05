import { Route } from "effect/ui"
import { Schema } from "effect"

// Every screen of the team assistant has a URL, threads included, so a link to a conversation opens
// it. Build links with `TeamAssistantRoute.print`.
export const TeamAssistantRoute = Route.union({
	/** the first channel */
	Home: Route.make("/"),
	Channel: Route.make("/channels/:channel", { params: { channel: Schema.String } }),
	Thread: Route.make("/channels/:channel/threads/:thread", { params: { channel: Schema.String, thread: Schema.String } }),
	Settings: Route.make("/settings"),
	NotFound: Route.make("/*"),
})
export type TeamAssistantRoute = typeof TeamAssistantRoute.Type

export const homeHref = () => TeamAssistantRoute.print(TeamAssistantRoute.Home())
export const channelHref = (channel: string) => TeamAssistantRoute.print(TeamAssistantRoute.Channel({ params: { channel } }))
export const threadHref = (channel: string, thread: string) => TeamAssistantRoute.print(TeamAssistantRoute.Thread({ params: { channel, thread } }))
export const settingsHref = () => TeamAssistantRoute.print(TeamAssistantRoute.Settings())

/** the sidebar's id: each page's header row draws its button on a phone */
export const SIDEBAR = "team-assistant-sidebar"
