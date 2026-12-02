import { Route } from "@effect/ui"
import { Schema } from "effect"

// Every screen of the personal assistant has a URL. Build links with these helpers.
export const PersonalAssistantRoute = Route.union({
	/** on a wide screen, the newest task; on a phone, the assistants */
	Home: Route.make("/"),
	/** an assistant's tasks: a phone's second screen */
	Assistant: Route.make("/assistants/:assistant", { params: { assistant: Schema.String } }),
	Task: Route.make("/tasks/:task", { params: { task: Schema.String } }),
	New: Route.make("/new"),
	NotFound: Route.make("/*"),
})
export type PersonalAssistantRoute = typeof PersonalAssistantRoute.Type

export const homeHref = PersonalAssistantRoute.print(PersonalAssistantRoute.Home())
export const newHref = PersonalAssistantRoute.print(PersonalAssistantRoute.New())
export const taskHref = (task: string) => PersonalAssistantRoute.print(PersonalAssistantRoute.Task({ params: { task } }))
export const assistantHref = (assistant: string) => PersonalAssistantRoute.print(PersonalAssistantRoute.Assistant({ params: { assistant } }))
