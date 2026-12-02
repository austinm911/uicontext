import { Command, Component, Router, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Layer, Option, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../agent/Agent.ts"
import { filterItems } from "../../kit/Filter.ts"
import { Empty } from "../../kit/States.ts"
import { sx } from "../../Sx.ts"
import { Toaster } from "../../Toast.ts"
import { clock, clockStart } from "../shared/clock.ts"
import { frame, TemplateFrame } from "../shared/Frame.ts"
import { followLinks } from "../shared/links.ts"
import { issueFields, me } from "./domain/Issue.ts"
import { IssuePage } from "./pages/issues/IssuePage.ts"
import { IssuesPage } from "./pages/IssuesPage.ts"
import { ListIssues } from "./queries/ListIssues.ts"
import { ListViews } from "./queries/ListViews.ts"
import { IssueTrackerRoute, viewHref } from "./routes.ts"
import { IssuesLive } from "./services/Issues.ts"

// The issue tracker's root: it holds the route and the clock, draws the app frame (saved views in
// the sidebar, with counts) and picks the page. It owns the `Issues` service's lifetime, so every page shares one
// workspace. `IssueTrackerApp` reads the route from the Router you provide (main.ts provides the
// browser's); `IssueTracker` brings its own in-memory Router, for mounting inside another app or a
// docs page, and takes the route to start on.

export const IssueTrackerMessage = UiSchema.TaggedEnum({
	ChangedRoute: { route: IssueTrackerRoute },
	Ticked: { now: Schema.String },
	FollowedLink: { href: Schema.String },
	/** an agent opens an issue by its id ("42") */
	RequestedOpenIssue: { id: Schema.String },
	/** an agent shows a saved view by its id ("triage") */
	RequestedOpenView: { view: Schema.String },
})

const IssueTrackerProps = Schema.Struct({
	route: Schema.optional(IssueTrackerRoute),
	/** who is signed in, for the sidebar; the sample person when left out */
	account: Schema.optional(Schema.Struct({ name: Schema.String, meta: Schema.String })),
})
const IssueTrackerModel = Schema.Struct({ route: IssueTrackerRoute, now: Schema.String })
type IssueTrackerModel = typeof IssueTrackerModel.Type

const FollowLinks = followLinks("IssueTracker/FollowLinks", IssueTrackerRoute, (href) => IssueTrackerMessage.FollowedLink({ href }))

const IssueTrackerAgent = Agent.contract({
	component: "IssueTracker",
	message: IssueTrackerMessage,
	id: () => "issue-tracker",
	label: () => "Issue tracker",
	snapshot: {
		schema: Schema.Struct({ page: Schema.String, path: Schema.String }),
		from: (model: IssueTrackerModel) => ({ page: model.route._tag, path: IssueTrackerRoute.print(model.route) }),
	},
	actions: {
		RequestedOpenIssue: { description: "Open an issue's page by its number, such as 42 for ENG-42" },
		RequestedOpenView: { description: "Show a saved view by its id, such as all, mine, triage or board" },
	},
})

const push = (route: IssueTrackerRoute) => Router.push(IssueTrackerRoute, route).pipe(Command.asNoop)

export const IssueTrackerNoDeps = Html.component({
	name: "IssueTracker",
	props: IssueTrackerProps,
	model: IssueTrackerModel,
	message: IssueTrackerMessage,
	queries: {
		issues: { query: ListIssues, args: () => ({}) },
		views: { query: ListViews, args: () => ({}) },
	},
}).make({
	init: ($) => ({ route: $.props.route ?? IssueTrackerRoute.Issues(), now: clockStart }),
	subscriptions: ($) => [
		Router.subscription(IssueTrackerRoute, $.model.route, (route) => IssueTrackerMessage.ChangedRoute({ route })),
		clock((now) => IssueTrackerMessage.Ticked({ now })),
		IssueTrackerAgent($),
	],
	update: {
		ChangedRoute: ($, { route }) => $.evolve({ route }),
		Ticked: ($, { now }) => $.evolve({ now }),
		FollowedLink: ($, { href }) => Option.match(IssueTrackerRoute.parse(href), { onNone: () => $.model, onSome: (route) => $.run(push(route)) }),
		RequestedOpenIssue: ($, { id }) => $.run(push(IssueTrackerRoute.Issue({ params: { id: id.replace(/^ENG-/iu, "") } }))),
		RequestedOpenView: ($, { view }) => {
			const first = AsyncResult.getOrElse($.queries.views, () => [])[0]?.id
			return $.run(push(view === first ? IssueTrackerRoute.Issues() : IssueTrackerRoute.View({ params: { view } })))
		},
	},
	view: (h, { route, now }) => {
		const issues = AsyncResult.getOrElse(h.queries.issues, () => [])
		const views = AsyncResult.getOrElse(h.queries.views, () => [])
		const first = views[0]?.id
		const current = route._tag === "Issues" ? first : route._tag === "View" ? route.params.view : undefined
		const loaded = AsyncResult.isSuccess(h.queries.issues)
		// toasts the pages post about the whole app, such as a new issue with a way to open it
		return h.div.attrs(sx(frame.root)).onMount(FollowLinks()).children(Toaster(h, {
			style: frame.root,
			action: (toast) => toast.id.startsWith("created:")
				? { label: "Open", message: IssueTrackerMessage.RequestedOpenIssue({ id: toast.id.slice("created:".length) }) }
				: undefined,
			children: [TemplateFrame(h, {
			app: { name: "Northstar", mark: "N", href: IssueTrackerRoute.print(IssueTrackerRoute.Issues()) },
			agentId: "issue-tracker-shell",
			account: h.props.account ?? { name: me.name, meta: me.meta },
			current,
			sections: [{
				label: "Views",
				items: views.map((saved) => ({
					id: saved.id,
					label: saved.label,
					href: viewHref(saved.id, first),
					icon: saved.view.layout === "board" ? "board" as const : saved.id === "mine" ? "person" as const : "issues" as const,
					count: loaded ? filterItems(issues, saved.view.filter, issueFields).length : undefined,
				})),
			}],
			main: IssueTrackerRoute.match(route, {
				// one instance for every view: the search carries over, and a change to the view's
				// filters that isn't saved yet belongs to the view it was made on
				Issues: () => IssuesPage(h, { key: "issues", props: { view: null } }),
				View: (route) => IssuesPage(h, { key: "issues", props: { view: route.params.view } }),
				Issue: (route) => IssuePage(h, { key: IssueTrackerRoute.printPath(route), props: { id: route.params.id, now } }),
				NotFound: () => h.div.attrs(sx(frame.page)).children(Empty(h, {
					heading: "h2", title: "Page not found", hint: "This link doesn’t match any page in the tracker.",
					actions: [h.a.attrs({ href: IssueTrackerRoute.print(IssueTrackerRoute.Issues()) }).children("Go to issues")],
				})),
			}),
		})],
		}))
	},
})

/** The root for a browser entry: the route comes from the Router the entry provides. */
export const IssueTrackerApp = IssueTrackerNoDeps.pipe(
	Component.provide(Layer.mergeAll(ListIssues.layer, ListViews.layer).pipe(Layer.provideMerge(IssuesLive))),
)

/** The whole app on its own in-memory Router, starting at `route` (the first view by default). */
export const IssueTracker = IssueTrackerApp.pipe(Component.provide((props: { readonly route?: IssueTrackerRoute | undefined }) =>
	Router.memory({ routes: IssueTrackerRoute, url: IssueTrackerRoute.print(props.route ?? IssueTrackerRoute.Issues()) })))
