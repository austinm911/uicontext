import { Route } from "@effect/ui"
import { Schema } from "effect"

// The board, optionally opened on one section. Build links with `BoardRoute.print`.
export const BoardRoute = Route.union({
	Board: Route.make("/", { search: { section: Schema.optional(Schema.String) } }),
	NotFound: Route.make("/*"),
})
export type BoardRoute = typeof BoardRoute.Type

export const sectionHref = (section: string) => BoardRoute.print(BoardRoute.Board({ search: { section } }))
