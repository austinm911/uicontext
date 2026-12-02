import { Command, Component, Router, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Layer, Option, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../agent/Agent.ts"
import { Empty } from "../../kit/States.ts"
import { sx } from "../../Sx.ts"
import { clock, clockStart } from "../shared/clock.ts"
import { frame, TemplateFrame } from "../shared/Frame.ts"
import { followLinks } from "../shared/links.ts"
import { builder } from "./domain/Workflow.ts"
import { RunsPage } from "./pages/workflows/runs/RunsPage.ts"
import { WorkflowPage } from "./pages/workflows/WorkflowPage.ts"
import { WorkflowsPage } from "./pages/WorkflowsPage.ts"
import { ListWorkflows } from "./queries/ListWorkflows.ts"
import { runsHref, WorkflowRoute, workflowHref } from "./routes.ts"
import { WorkflowsLive } from "./services/Workflows.ts"

// The workflow builder's root: it holds the route and the clock, draws the app frame (every
// workflow in the sidebar, and the open one's editor and run history), and picks the page. It owns
// the `Workflows` service's lifetime, so every page shares one workspace. `AutomationBuilderApp`
// reads the route from the Router you provide (main.ts provides the browser's); `AutomationBuilder`
// brings its own in-memory Router, for mounting inside another app or a docs page.

export const AutomationBuilderMessage = UiSchema.TaggedEnum({
	ChangedRoute: { route: WorkflowRoute },
	FollowedLink: { href: Schema.String },
	Ticked: { now: Schema.String },
	/** an agent opens a workflow's editor by its id */
	RequestedOpenWorkflow: { id: Schema.String },
	/** an agent opens a workflow's run history by its id */
	RequestedOpenRuns: { id: Schema.String },
})

const AutomationBuilderModel = Schema.Struct({ route: WorkflowRoute, now: Schema.String })
type AutomationBuilderModel = typeof AutomationBuilderModel.Type

const FollowLinks = followLinks("AutomationBuilder/FollowLinks", WorkflowRoute, (href) => AutomationBuilderMessage.FollowedLink({ href }))
const push = (route: WorkflowRoute) => Router.push(WorkflowRoute, route).pipe(Command.asNoop)

const AutomationBuilderAgent = Agent.contract({
	component: "AutomationBuilder",
	message: AutomationBuilderMessage,
	id: () => "automation-builder",
	label: () => "Workflow builder",
	snapshot: {
		schema: Schema.Struct({ page: Schema.String, path: Schema.String }),
		from: (model: AutomationBuilderModel) => ({ page: model.route._tag, path: WorkflowRoute.print(model.route) }),
	},
	actions: {
		RequestedOpenWorkflow: { description: "Open a workflow's editor by its id, such as lead-intake" },
		RequestedOpenRuns: { description: "Open a workflow's run history by its id" },
	},
})

const dots = { on: "#16a34a", off: "#a1a1aa", draft: "#d97706" } as const

export const AutomationBuilderNoDeps = Html.component({
	name: "AutomationBuilder",
	props: Schema.Struct({ route: Schema.optional(WorkflowRoute) }),
	model: AutomationBuilderModel,
	message: AutomationBuilderMessage,
	queries: { workflows: { query: ListWorkflows, args: () => ({}) } },
}).make({
	init: ($) => ({ route: $.props.route ?? WorkflowRoute.Workflows(), now: clockStart }),
	subscriptions: ($) => [
		Router.subscription(WorkflowRoute, $.model.route, (route) => AutomationBuilderMessage.ChangedRoute({ route })),
		clock((now) => AutomationBuilderMessage.Ticked({ now })),
		AutomationBuilderAgent($),
	],
	update: {
		ChangedRoute: ($, { route }) => $.evolve({ route }),
		FollowedLink: ($, { href }) => Option.match(WorkflowRoute.parse(href), { onNone: () => $.model, onSome: (route) => $.run(push(route)) }),
		Ticked: ($, { now }) => $.evolve({ now }),
		RequestedOpenWorkflow: ($, { id }) => $.run(push(WorkflowRoute.Workflow({ params: { id } }))),
		RequestedOpenRuns: ($, { id }) => $.run(push(WorkflowRoute.Runs({ params: { id } }))),
	},
	view: (h, { route, now }) => {
		const workflows = AsyncResult.getOrElse(h.queries.workflows, () => [])
		const home = WorkflowRoute.print(WorkflowRoute.Workflows())
		const open = route._tag === "Workflow" || route._tag === "Runs" || route._tag === "Run" ? route.params.id : undefined
		const current = route._tag === "Workflows" ? "all" : route._tag === "Workflow" ? "editor" : route._tag === "NotFound" ? undefined : "runs"
		const openWorkflow = workflows.find((w) => w.id === open)
		return h.div.attrs(sx(frame.root)).onMount(FollowLinks()).children(TemplateFrame(h, {
			app: { name: "Relay", mark: "R", href: home },
			agentId: "automation-builder-shell",
			account: { name: builder.name, meta: "Automations" },
			current,
			sections: [
				{ items: [{ id: "all", label: "All workflows", href: home, icon: "flow", count: AsyncResult.isSuccess(h.queries.workflows) ? workflows.length : undefined }] },
				...(open === undefined ? [] : [{ label: openWorkflow?.title ?? "Workflow", items: [
					{ id: "editor", label: "Editor", href: workflowHref(open), icon: "flow" as const },
					{ id: "runs", label: "Run history", href: runsHref(open), icon: "clock" as const, count: openWorkflow?.runs },
				] }]),
				{ label: "Workflows", items: workflows.filter((w) => w.id !== open).map((w) => ({ id: `workflow:${w.id}`, label: w.title, href: workflowHref(w.id), dot: dots[w.status] })) },
			],
			main: WorkflowRoute.match(route, {
				Workflows: () => WorkflowsPage(h, { key: "workflows", props: { now } }),
				Workflow: (route) => WorkflowPage(h, { key: `editor:${route.params.id}`, props: { id: route.params.id, now, ...(route.search.step === undefined ? {} : { step: route.search.step }) } }),
				// one instance per workflow's history: opening another run keeps the list in place
				Runs: (route) => RunsPage(h, { key: `runs:${route.params.id}`, props: { id: route.params.id, run: null, now } }),
				Run: (route) => RunsPage(h, { key: `runs:${route.params.id}`, props: { id: route.params.id, run: route.params.run, now } }),
				NotFound: () => h.div.attrs(sx(frame.page)).children(Empty(h, {
					heading: "h2", title: "Page not found", hint: "This link doesn’t match a workflow or a run.",
					actions: [h.a.attrs({ href: home }).children("All workflows")],
				})),
			}),
		}))
	},
})

/** The root for a browser entry: the route comes from the Router the entry provides. */
export const AutomationBuilderApp = AutomationBuilderNoDeps.pipe(Component.provide(ListWorkflows.layer.pipe(Layer.provideMerge(WorkflowsLive))))

/** The whole app on its own in-memory Router, starting at `route` (the workflow list by default). */
export const AutomationBuilder = AutomationBuilderApp.pipe(Component.provide((props: { readonly route?: WorkflowRoute | undefined }) =>
	Router.memory({ routes: WorkflowRoute, url: WorkflowRoute.print(props.route ?? WorkflowRoute.Workflows()) })))
