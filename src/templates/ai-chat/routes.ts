import { Route } from "@effect/ui"
import { Schema } from "effect"

// Every screen of the chat app has a URL, so a chat can be bookmarked and shared with yourself.
// Build links with these helpers.
export const AiChatRoute = Route.union({
	/** a new chat */
	Home: Route.make("/"),
	Chat: Route.make("/c/:id", { params: { id: Schema.String } }),
	NotFound: Route.make("/*"),
})
export type AiChatRoute = typeof AiChatRoute.Type

export const homeHref = AiChatRoute.print(AiChatRoute.Home())
export const chatHref = (id: string) => AiChatRoute.print(AiChatRoute.Chat({ params: { id } }))
/** the conversation list's link pattern */
export const chatPattern = "/c/:id"
