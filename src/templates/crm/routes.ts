import { Route } from "effect/ui"
import { Schema } from "effect"

// Every screen of the CRM has a URL. Build links with `CrmRoute.print`, never by hand: under a base
// path (an app mounted at `/sales`) the printed URL carries it.
export const CrmRoute = Route.union({
	/** the pipeline board */
	Pipeline: Route.make("/"),
	/** the deals table, on its first saved view */
	Deals: Route.make("/deals"),
	DealsView: Route.make("/deals/views/:view", { params: { view: Schema.String } }),
	Deal: Route.make("/deals/:id", { params: { id: Schema.String } }),
	Companies: Route.make("/companies"),
	Company: Route.make("/companies/:id", { params: { id: Schema.String } }),
	People: Route.make("/people"),
	Person: Route.make("/people/:id", { params: { id: Schema.String } }),
	Inbox: Route.make("/inbox"),
	Email: Route.make("/inbox/:id", { params: { id: Schema.String } }),
	Tasks: Route.make("/tasks"),
	Reports: Route.make("/reports"),
	Import: Route.make("/import"),
	NotFound: Route.make("/*"),
})
export type CrmRoute = typeof CrmRoute.Type

export const dealHref = (id: string) => CrmRoute.print(CrmRoute.Deal({ params: { id } }))
export const companyHref = (id: string) => CrmRoute.print(CrmRoute.Company({ params: { id } }))
export const personHref = (id: string) => CrmRoute.print(CrmRoute.Person({ params: { id } }))
export const emailHref = (id: string) => CrmRoute.print(CrmRoute.Email({ params: { id } }))
export const dealsViewRoute = (view: string, first: string | undefined) =>
	view === first ? CrmRoute.Deals() : CrmRoute.DealsView({ params: { view } })
export const href = (route: CrmRoute) => CrmRoute.print(route)

/** the sidebar's id: each page's header row draws its button on a phone */
export const SIDEBAR = "crm-sidebar"
