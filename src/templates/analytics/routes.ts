import { Route } from "effect/ui"
import { Schema } from "effect"

// Every screen of the analytics app has a URL. Build links with `AnalyticsRoute.print`, never by
// hand: under a base path (an app mounted at `/insights`) the printed URL carries it.
export const AnalyticsRoute = Route.union({
	Overview: Route.make("/"),
	Funnels: Route.make("/funnels"),
	Users: Route.make("/users"),
	/** a user's details, in a drawer over the list */
	User: Route.make("/users/:id", { params: { id: Schema.String } }),
	Events: Route.make("/events"),
	Event: Route.make("/events/:name", { params: { name: Schema.String } }),
	Settings: Route.make("/settings"),
	SettingsTab: Route.make("/settings/:tab", { params: { tab: Schema.String } }),
	NotFound: Route.make("/*"),
})
export type AnalyticsRoute = typeof AnalyticsRoute.Type

export const userHref = (id: string) => AnalyticsRoute.print(AnalyticsRoute.User({ params: { id } }))
export const eventHref = (name: string) => AnalyticsRoute.print(AnalyticsRoute.Event({ params: { name } }))
export const settingsHref = (tab: string) => AnalyticsRoute.print(tab === "team" ? AnalyticsRoute.Settings() : AnalyticsRoute.SettingsTab({ params: { tab } }))

/** the sidebar's id: each page's header row draws its button on a phone */
export const SIDEBAR = "analytics-sidebar"
