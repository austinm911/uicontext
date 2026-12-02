import { Route } from "@effect/ui"
import { Schema } from "effect"

// Every screen of the design tool has a URL: the file on a page, in a mode. Build links with
// `DesignRoute.print`, never by hand.
export const DesignRoute = Route.union({
	/** the file's first page */
	File: Route.make("/"),
	/** a page of the file; `node` selects a layer and brings it into view */
	Page: Route.make("/pages/:page", { params: { page: Schema.String }, search: { node: Schema.optional(Schema.String) } }),
	NotFound: Route.make("/*"),
})
export type DesignRoute = typeof DesignRoute.Type

export const pageHref = (page: string) => DesignRoute.print(DesignRoute.Page({ params: { page } }))
