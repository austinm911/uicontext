import { Route } from "effect/ui"
import { Schema } from "effect"

// Every screen of Work has a URL. Build links with these helpers.
export const WorkRoute = Route.union({
	/** what you're working on: the greeting, commands and composer */
	Home: Route.make("/"),
	Task: Route.make("/tasks/:task", { params: { task: Schema.String } }),
	Scheduled: Route.make("/scheduled"),
	NotFound: Route.make("/*"),
})
export type WorkRoute = typeof WorkRoute.Type

export const homeHref = () => WorkRoute.print(WorkRoute.Home())
export const scheduledHref = () => WorkRoute.print(WorkRoute.Scheduled())
export const taskHref = (task: string) => WorkRoute.print(WorkRoute.Task({ params: { task } }))
