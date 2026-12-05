import { Route } from "effect/ui"
import { Schema } from "effect"

// Every screen of the chat app has a URL, so a chat or a project can be bookmarked and shared with
// yourself. Build links with these helpers.
export const AiChatRoute = Route.union({
	/** a new chat */
	Home: Route.make("/"),
	/** a project's home: a new chat in it, its chats and its knowledge */
	Project: Route.make("/p/:id", { params: { id: Schema.String } }),
	Chat: Route.make("/c/:id", { params: { id: Schema.String } }),
	NotFound: Route.make("/*"),
})
export type AiChatRoute = typeof AiChatRoute.Type

export const homeHref = () => AiChatRoute.print(AiChatRoute.Home())
export const chatHref = (id: string) => AiChatRoute.print(AiChatRoute.Chat({ params: { id } }))
export const projectHref = (id: string) => AiChatRoute.print(AiChatRoute.Project({ params: { id } }))
/** the conversation list's link patterns, under the routes' base like every printed link */
const underBase = (pattern: string) => `${AiChatRoute.base().replace(/\/$/u, "")}${pattern}`
export const chatPattern = () => underBase("/c/:id")
export const projectPattern = () => underBase("/p/:id")
