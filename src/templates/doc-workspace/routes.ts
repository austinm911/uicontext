import { Route } from "@effect/ui"
import { Schema } from "effect"

// Every screen of the doc workspace has a URL. Build links with `DocWorkspaceRoute.print`, never by
// hand: under a base path (an app mounted at `/docs`) the printed URL carries it.
export const DocWorkspaceRoute = Route.union({
	/** the workspace's start page */
	Home: Route.make("/"),
	Page: Route.make("/pages/:id", { params: { id: Schema.String } }),
	Trash: Route.make("/trash"),
	/** today's daily note: opens it, making it first if needed */
	Today: Route.make("/today"),
	NotFound: Route.make("/*"),
})
export type DocWorkspaceRoute = typeof DocWorkspaceRoute.Type

export const pageHref = (id: string) => DocWorkspaceRoute.print(DocWorkspaceRoute.Page({ params: { id } }))
export const homeHref = () => DocWorkspaceRoute.print(DocWorkspaceRoute.Home())
export const trashHref = () => DocWorkspaceRoute.print(DocWorkspaceRoute.Trash())
export const todayHref = () => DocWorkspaceRoute.print(DocWorkspaceRoute.Today())
