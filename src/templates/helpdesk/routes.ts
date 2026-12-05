import { Route } from "effect/ui"
import { Schema } from "effect"
import { QueueView } from "./domain/Helpdesk.ts"

// Every screen of the helpdesk has a URL. Build links with `HelpdeskRoute.print`, never by hand:
// under a base path (an app mounted at `/support`) the printed URL carries it.
export const HelpdeskRoute = Route.union({
	/** the queue, on its first view: tickets nobody owns yet */
	Queue: Route.make("/"),
	View: Route.make("/views/:view", { params: { view: Schema.String } }),
	/** a ticket; `view` is the queue it was opened from, for the next and previous ticket */
	Ticket: Route.make("/tickets/:id", { params: { id: Schema.String }, search: { view: Schema.optional(QueueView) } }),
	Customers: Route.make("/customers"),
	Customer: Route.make("/customers/:id", { params: { id: Schema.String } }),
	Orgs: Route.make("/orgs"),
	Org: Route.make("/orgs/:id", { params: { id: Schema.String } }),
	Articles: Route.make("/articles"),
	Article: Route.make("/articles/:id", { params: { id: Schema.String } }),
	Reports: Route.make("/reports"),
	Settings: Route.make("/settings"),
	SettingsTab: Route.make("/settings/:tab", { params: { tab: Schema.String } }),
	NotFound: Route.make("/*"),
})
export type HelpdeskRoute = typeof HelpdeskRoute.Type

export const viewRoute = (view: QueueView) => (view === "unassigned" ? HelpdeskRoute.Queue() : HelpdeskRoute.View({ params: { view } }))
export const ticketRoute = (id: string, view?: QueueView) => HelpdeskRoute.Ticket({ params: { id }, search: view === undefined ? {} : { view } })
export const ticketHref = (id: string, view?: QueueView) => HelpdeskRoute.print(ticketRoute(id, view))
export const customerHref = (id: string) => HelpdeskRoute.print(HelpdeskRoute.Customer({ params: { id } }))
export const orgHref = (id: string) => HelpdeskRoute.print(HelpdeskRoute.Org({ params: { id } }))
export const articleHref = (id: string) => HelpdeskRoute.print(HelpdeskRoute.Article({ params: { id } }))
export const settingsHref = (tab: string) => HelpdeskRoute.print(tab === "slas" ? HelpdeskRoute.Settings() : HelpdeskRoute.SettingsTab({ params: { tab } }))

/** the sidebar's id: each page's header row draws its button on a phone */
export const SIDEBAR = "helpdesk-sidebar"
