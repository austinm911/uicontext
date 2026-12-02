import { Route } from "@effect/ui"
import { Schema } from "effect"

// Every screen of the issue tracker has a URL. Build links with `IssueTrackerRoute.print`, never by
// hand: under a base path (an app mounted at `/tracker`) the printed URL carries it.
export const IssueTrackerRoute = Route.union({
	/** the first saved view */
	Issues: Route.make("/"),
	View: Route.make("/views/:view", { params: { view: Schema.String } }),
	Issue: Route.make("/issues/:id", { params: { id: Schema.String } }),
	NotFound: Route.make("/*"),
})
export type IssueTrackerRoute = typeof IssueTrackerRoute.Type

export const viewHref = (view: string, first: string | undefined) =>
	IssueTrackerRoute.print(view === first ? IssueTrackerRoute.Issues() : IssueTrackerRoute.View({ params: { view } }))
export const issueHref = (id: string) => IssueTrackerRoute.print(IssueTrackerRoute.Issue({ params: { id } }))
