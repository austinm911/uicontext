import { Command, Component, Router, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Layer, Option, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../agent/Agent.ts"
import { Empty } from "../../kit/States.ts"
import { sx } from "../../Sx.ts"
import { clock, sampleNow } from "../shared/clock.ts"
import { frame, TemplateFrame } from "../shared/Frame.ts"
import { followLinks } from "../shared/links.ts"
import { person } from "./domain/Assistant.ts"
import { ApprovalsPage } from "./pages/approvals/ApprovalsPage.ts"
import { TasksPage } from "./pages/tasks/TasksPage.ts"
import { TodayPage } from "./pages/TodayPage.ts"
import { ListProposals } from "./queries/ListProposals.ts"
import { ListTasks } from "./queries/ListTasks.ts"
import { approvalsHref, chatHref, PersonalAssistantRoute, tasksHref, todayHref } from "./routes.ts"
import { AssistantLive } from "./services/Assistant.ts"

// The personal assistant's root: it holds the route and the clock, draws the app frame (with open
// tasks and waiting approvals counted in the sidebar) and picks the page. It owns the `Assistant`
// service's lifetime, so every page shares one day. `PersonalAssistantApp` reads the route from the
// Router you provide (main.ts provides the browser's); `PersonalAssistant` brings its own in-memory
// Router, for mounting inside another app or a docs page, and takes the route to start on.

const Page = Schema.Literals(["today", "chat", "tasks", "approvals"])

export const PersonalAssistantMessage = UiSchema.TaggedEnum({
	ChangedRoute: { route: PersonalAssistantRoute },
	FollowedLink: { href: Schema.String },
	Ticked: { now: Schema.String },
	/** an agent opens a page */
	RequestedOpenPage: { page: Page },
})

const PersonalAssistantProps = Schema.Struct({
	route: Schema.optional(PersonalAssistantRoute),
	/** who is signed in, for the sidebar; the sample person when left out */
	account: Schema.optional(Schema.Struct({ name: Schema.String, meta: Schema.String })),
})
const PersonalAssistantModel = Schema.Struct({ route: PersonalAssistantRoute, now: Schema.String })
type PersonalAssistantModel = typeof PersonalAssistantModel.Type

const FollowLinks = followLinks("PersonalAssistant/FollowLinks", PersonalAssistantRoute, (href) => PersonalAssistantMessage.FollowedLink({ href }))

const PersonalAssistantAgent = Agent.contract({
	component: "PersonalAssistant",
	message: PersonalAssistantMessage,
	id: () => "personal-assistant",
	label: () => "Personal assistant",
	snapshot: {
		schema: Schema.Struct({ page: Schema.String, path: Schema.String }),
		from: (model: PersonalAssistantModel) => ({ page: model.route._tag, path: PersonalAssistantRoute.print(model.route) }),
	},
	actions: {
		RequestedOpenPage: { description: "Open a page: today, chat, tasks or approvals" },
	},
})

const push = (route: PersonalAssistantRoute) => Router.push(PersonalAssistantRoute, route).pipe(Command.asNoop)
const routeOf = { today: PersonalAssistantRoute.Today(), chat: PersonalAssistantRoute.Chat(), tasks: PersonalAssistantRoute.Tasks(), approvals: PersonalAssistantRoute.Approvals() }

export const PersonalAssistantNoDeps = Html.component({
	name: "PersonalAssistant",
	props: PersonalAssistantProps,
	model: PersonalAssistantModel,
	message: PersonalAssistantMessage,
	queries: {
		tasks: { query: ListTasks, args: () => ({}) },
		proposals: { query: ListProposals, args: () => ({}) },
	},
}).make({
	init: ($) => ({ route: $.props.route ?? PersonalAssistantRoute.Today(), now: sampleNow }),
	subscriptions: ($) => [
		Router.subscription(PersonalAssistantRoute, $.model.route, (route) => PersonalAssistantMessage.ChangedRoute({ route })),
		clock((now) => PersonalAssistantMessage.Ticked({ now })),
		PersonalAssistantAgent($),
	],
	update: {
		ChangedRoute: ($, { route }) => $.evolve({ route }),
		Ticked: ($, { now }) => $.evolve({ now }),
		FollowedLink: ($, { href }) => Option.match(PersonalAssistantRoute.parse(href), { onNone: () => $.model, onSome: (route) => $.run(push(route)) }),
		RequestedOpenPage: ($, { page }) => $.run(push(routeOf[page])),
	},
	view: (h, { route, now }) => {
		const open = AsyncResult.isSuccess(h.queries.tasks) ? h.queries.tasks.value.filter((t) => !t.done).length : undefined
		const waiting = AsyncResult.isSuccess(h.queries.proposals) ? h.queries.proposals.value.filter((p) => p.state._tag === "Pending").length : undefined
		return h.div.attrs(sx(frame.root)).onMount(FollowLinks()).children(TemplateFrame(h, {
			app: { name: "Lumen", mark: "L", href: todayHref },
			agentId: "personal-assistant-shell",
			account: h.props.account ?? { name: person.name, meta: "Personal" },
			current: route._tag === "NotFound" ? undefined : route._tag,
			sections: [{
				items: [
					{ id: "Today", label: "Today", href: todayHref, icon: "sun" },
					{ id: "Chat", label: "Chat", href: chatHref, icon: "chat" },
					{ id: "Tasks", label: "Tasks", href: tasksHref, icon: "issues", count: open },
					{ id: "Approvals", label: "Approvals", href: approvalsHref, icon: "check", count: waiting },
				],
			}],
			main: PersonalAssistantRoute.match(route, {
				// one page for Today and Chat: the conversation stays mounted between them
				Today: () => TodayPage(h, { key: "day", props: { view: "today", now } }),
				Chat: () => TodayPage(h, { key: "day", props: { view: "chat", now } }),
				Tasks: () => TasksPage(h, { key: "tasks", props: { now } }),
				Approvals: () => ApprovalsPage(h, { key: "approvals", props: { now } }),
				NotFound: () => h.div.attrs(sx(frame.page)).children(Empty(h, {
					heading: "h2", title: "Page not found", hint: "This link doesn’t match any page of your assistant.",
					actions: [h.a.attrs({ href: todayHref }).children("Go to today")],
				})),
			}),
		}))
	},
})

/** The root for a browser entry: the route comes from the Router the entry provides. */
export const PersonalAssistantApp = PersonalAssistantNoDeps.pipe(
	Component.provide(Layer.mergeAll(ListTasks.layer, ListProposals.layer).pipe(Layer.provideMerge(AssistantLive))),
)

/** The whole app on its own in-memory Router, starting at `route` (Today by default). */
export const PersonalAssistant = PersonalAssistantApp.pipe(Component.provide((props: { readonly route?: PersonalAssistantRoute | undefined }) =>
	Router.memory({ routes: PersonalAssistantRoute, url: PersonalAssistantRoute.print(props.route ?? PersonalAssistantRoute.Today()) })))
