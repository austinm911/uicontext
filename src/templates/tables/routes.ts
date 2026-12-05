import { Route } from "effect/ui"
import { Schema } from "effect"
import { type TableName, tableSlug } from "./domain/Base.ts"

// Every screen of the database has a URL. Build links with `TablesRoute.print`, never by hand.
export const TablesRoute = Route.union({
	/** the first table's first view */
	Home: Route.make("/"),
	/** a table, on its first saved view */
	Table: Route.make("/tables/:table", { params: { table: Schema.String } }),
	View: Route.make("/tables/:table/views/:view", { params: { table: Schema.String, view: Schema.String } }),
	Record: Route.make("/tables/:table/records/:id", { params: { table: Schema.String, id: Schema.String } }),
	NotFound: Route.make("/*"),
})
export type TablesRoute = typeof TablesRoute.Type

export const tableHref = (table: TableName) => TablesRoute.print(TablesRoute.Table({ params: { table: tableSlug(table) } }))
export const viewRoute = (table: TableName, view: string, first: string | undefined) =>
	view === first ? TablesRoute.Table({ params: { table: tableSlug(table) } }) : TablesRoute.View({ params: { table: tableSlug(table), view } })
export const recordRoute = (table: TableName, id: string) => TablesRoute.Record({ params: { table: tableSlug(table), id } })
export const recordHref = (table: TableName, id: string) => TablesRoute.print(recordRoute(table, id))

/** the sidebar's id: each page's header row draws its button on a phone */
export const SIDEBAR = "tables-sidebar"
