import { Route } from "@effect/ui"

// Every screen of the personal assistant has a URL. Build links with `PersonalAssistantRoute.print`.
export const PersonalAssistantRoute = Route.union({
	/** the morning brief, the conversation, and the day at a glance */
	Today: Route.make("/"),
	Chat: Route.make("/chat"),
	Tasks: Route.make("/tasks"),
	Approvals: Route.make("/approvals"),
	NotFound: Route.make("/*"),
})
export type PersonalAssistantRoute = typeof PersonalAssistantRoute.Type

export const todayHref = PersonalAssistantRoute.print(PersonalAssistantRoute.Today())
export const chatHref = PersonalAssistantRoute.print(PersonalAssistantRoute.Chat())
export const tasksHref = PersonalAssistantRoute.print(PersonalAssistantRoute.Tasks())
export const approvalsHref = PersonalAssistantRoute.print(PersonalAssistantRoute.Approvals())
