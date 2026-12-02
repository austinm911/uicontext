import { Route } from "@effect/ui"
import { Schema } from "effect"

// Every screen of the coding agent has a URL. Build links with `CodingAgentRoute.print`, never by
// hand: under a base path the printed URL carries it.
export const CodingAgentRoute = Route.union({
	/** every session, with what each needs from you */
	Sessions: Route.make("/"),
	NewSession: Route.make("/sessions/new"),
	PullRequest: Route.make("/sessions/:id/pull-request", { params: { id: Schema.String } }),
	Session: Route.make("/sessions/:id", { params: { id: Schema.String } }),
	NotFound: Route.make("/*"),
})
export type CodingAgentRoute = typeof CodingAgentRoute.Type

export const sessionsHref = () => CodingAgentRoute.print(CodingAgentRoute.Sessions())
export const newSessionHref = () => CodingAgentRoute.print(CodingAgentRoute.NewSession())
export const sessionHref = (id: string) => CodingAgentRoute.print(CodingAgentRoute.Session({ params: { id } }))
export const pullRequestHref = (id: string) => CodingAgentRoute.print(CodingAgentRoute.PullRequest({ params: { id } }))
