import { Command, Component, Mount, Router, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Layer, Option, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../agent/Agent.ts"
import { AgentConfirm } from "../../agent/AgentConfirm.ts"
import { Empty, Skeleton } from "../../kit/States.ts"
import { sx } from "../../Sx.ts"
import { color } from "../../tokens.stylex.ts"
import { clock, sampleNow } from "../shared/clock.ts"
import { frame } from "../shared/Frame.ts"
import { followLinks } from "../shared/links.ts"
import { TrackWidth } from "../shared/width.ts"
import { Sidebar } from "./components/Sidebar.ts"
import { AssistantPage } from "./pages/assistants/AssistantPage.ts"
import { NewTaskPage } from "./pages/new/NewTaskPage.ts"
import { TaskPage } from "./pages/tasks/TaskPage.ts"
import { WatchOverview } from "./queries/WatchOverview.ts"
import { homeHref, PersonalAssistantRoute } from "./routes.ts"
import { Assistants, AssistantsLive } from "./services/Assistants.ts"

// The personal assistant's root: a workspace of assistants that each own task threads. It holds
// the route, the clock, the workspace and the sidebar's search, draws the assistants and their
// tasks beside the open task, and picks the page. It owns the `Assistants` service's lifetime. On a
// phone it's three screens: assistants, then an assistant's tasks, then the task.
//
// `PersonalAssistantApp` reads the route from the Router you provide (main.ts provides the
// browser's); `PersonalAssistant` brings its own in-memory Router, for a docs page or another app.

export const PersonalAssistantMessage = UiSchema.TaggedEnum({
	ChangedRoute: { route: PersonalAssistantRoute },
	FollowedLink: { href: Schema.String },
	Ticked: { now: Schema.String },
	ChangedWidth: { phone: Schema.Boolean },
	PickedWorkspace: { workspace: Schema.String },
	ClickedSearch: {},
	UpdatedSearch: { query: Schema.String },
	ToggledBell: { open: Schema.Boolean },
	ToggledStar: { assistant: Schema.String, on: Schema.Boolean },
	/** an agent opens a task, an assistant, or the new-task page */
	RequestedOpen: { task: Schema.optional(Schema.String), assistant: Schema.optional(Schema.String) },
	RequestedNewTask: {},
})

export class StarAssistant extends Command.Service<StarAssistant>()("personal-assistant/StarAssistant", { args: { assistant: Schema.String, on: Schema.Boolean } }) {
	static readonly layer = this.toLayer(Assistants.useSync((assistants) => ({ assistant, on }) => assistants.star(assistant, on)))
}

const PersonalAssistantProps = Schema.Struct({
	route: Schema.optional(PersonalAssistantRoute),
	/** who is signed in, for the sidebar; the sample person when left out */
	account: Schema.optional(Schema.Struct({ name: Schema.String, meta: Schema.String })),
})
const PersonalAssistantModel = Schema.Struct({
	route: PersonalAssistantRoute, now: Schema.String, phone: Schema.Boolean, workspace: Schema.String,
	searchOpen: Schema.Boolean, query: Schema.String, bellOpen: Schema.Boolean,
})
type PersonalAssistantModel = typeof PersonalAssistantModel.Type

const FollowLinks = followLinks("PersonalAssistant/FollowLinks", PersonalAssistantRoute, (href) => PersonalAssistantMessage.FollowedLink({ href }))

const PersonalAssistantAgent = Agent.contract({
	component: "PersonalAssistant",
	message: PersonalAssistantMessage,
	id: () => "personal-assistant",
	label: () => "Personal assistant",
	snapshot: {
		schema: Schema.Struct({ page: Schema.String, path: Schema.String, workspace: Schema.String }),
		from: (model: PersonalAssistantModel) => ({ page: model.route._tag, path: PersonalAssistantRoute.print(model.route), workspace: model.workspace }),
	},
	actions: {
		RequestedOpen: { description: "Open a task by its id, or an assistant's tasks by its id (main, accounts, purchasing, email, reports, payroll, personal)" },
		RequestedNewTask: { description: "Open the new-task page" },
		ToggledStar: { description: "Star or unstar an assistant" },
	},
})

const push = (route: PersonalAssistantRoute) => Router.push(PersonalAssistantRoute, route).pipe(Command.asNoop)

const phoneQuery = "@container workspace (max-width: 639px)"
const styles = stylex.create({
	frame: { containerName: "workspace", containerType: "inline-size" },
	grid: { display: "grid", gridTemplateColumns: { default: "minmax(240px, 272px) minmax(0, 1fr)", [phoneQuery]: "minmax(0, 1fr)" }, height: "100%", minHeight: 0, backgroundColor: color.panel },
	side: { minWidth: 0, minHeight: 0, borderInlineEndWidth: { default: 1, [phoneQuery]: 0 }, borderInlineEndStyle: "solid", borderInlineEndColor: color.line },
	main: { display: "flex", flexDirection: "column", minWidth: 0, minHeight: 0 },
	hide: { display: { default: "flex", [phoneQuery]: "none" } },
	hideSide: { display: { default: "block", [phoneQuery]: "none" } },
})

export const PersonalAssistantNoDeps = Html.component({
	name: "PersonalAssistant",
	props: PersonalAssistantProps,
	model: PersonalAssistantModel,
	message: PersonalAssistantMessage,
	queries: { overview: { query: WatchOverview, args: () => ({}) } },
	restore: (model) => ({ ...model, bellOpen: false }),
}).make({
	init: ($) => ({ route: $.props.route ?? PersonalAssistantRoute.Home(), now: sampleNow, phone: false, workspace: "harbor", searchOpen: false, query: "", bellOpen: false }),
	subscriptions: ($) => [
		Router.subscription(PersonalAssistantRoute, $.model.route, (route) => PersonalAssistantMessage.ChangedRoute({ route })),
		clock((now) => PersonalAssistantMessage.Ticked({ now })),
		PersonalAssistantAgent($),
	],
	update: {
		ChangedRoute: ($, { route }) => $.evolve({ route, bellOpen: false }),
		FollowedLink: ($, { href }) => Option.match(PersonalAssistantRoute.parse(href), { onNone: () => $.model, onSome: (route) => $.run(push(route)) }),
		Ticked: ($, { now }) => $.evolve({ now }),
		ChangedWidth: ($, { phone }) => $.evolve({ phone }),
		PickedWorkspace: ($, { workspace }) => $.evolve({ workspace }).run(push(PersonalAssistantRoute.Home())),
		ClickedSearch: ($) => $.evolve({ searchOpen: (open) => !open, query: "" }),
		UpdatedSearch: ($, { query }) => $.evolve({ query }),
		ToggledBell: ($, { open }) => $.evolve({ bellOpen: open }),
		ToggledStar: ($, { assistant, on }) => $.run(StarAssistant.make({ assistant, on })),
		RequestedOpen: ($, { task, assistant }) => task !== undefined
			? $.run(push(PersonalAssistantRoute.Task({ params: { task } })))
			: assistant !== undefined ? $.run(push(PersonalAssistantRoute.Assistant({ params: { assistant } }))) : $.model,
		RequestedNewTask: ($) => $.run(push(PersonalAssistantRoute.New())),
	},
	view: (h, model) => {
		const { route, now, phone } = model
		const result = h.queries.overview
		const overview = AsyncResult.isSuccess(result) ? result.value : undefined
		const assistants = (overview?.assistants ?? []).filter((a) => a.workspace === model.workspace)
		const ids = new Set(assistants.map((a) => a.id))
		const tasks = (overview?.tasks ?? []).filter((t) => ids.has(t.assistant))
		// a wide screen always shows a task: the one asked for, the assistant's newest, or the newest overall
		const taskId = route._tag === "Task" ? route.params.task
			: route._tag === "Assistant" && !phone ? tasks.find((t) => t.assistant === route.params.assistant)?.id
			: route._tag === "Home" && !phone ? (tasks.find((t) => t.state === "working" || t.unread) ?? tasks[0])?.id
			: undefined
		const task = (overview?.tasks ?? []).find((t) => t.id === taskId)
		const assistantId = task?.assistant ?? (route._tag === "Assistant" ? route.params.assistant : undefined)
		const home = route._tag === "Home"
		const notFound = (title: string, hint: string) => Empty(h, { heading: "h2", title, hint, actions: [h.a.attrs({ href: homeHref }).children("See your assistants")] })
		const main = () => {
			if (overview === undefined) return Skeleton(h, { label: "Loading", shape: "rows", count: 6 })
			if (route._tag === "New") return NewTaskPage(h, { key: "new", props: { assistants, ...(assistantId === undefined ? {} : { initialAssistant: assistantId }) } })
			if (route._tag === "NotFound") return notFound("Page not found", "This link doesn't match any page.")
			if (route._tag === "Assistant" && phone) {
				const assistant = assistants.find((a) => a.id === route.params.assistant)
				return assistant === undefined ? notFound("No such assistant", "It may be in another workspace.") : AssistantPage(h, { assistant, tasks, now })
			}
			const assistant = (overview.assistants).find((a) => a.id === task?.assistant)
			if (task === undefined || assistant === undefined) {
				return home ? notFound("Nothing here yet", "Start a task and an assistant takes it on.") : notFound("This task doesn't exist", "It may have been deleted, or the link is mistyped.")
			}
			return TaskPage(h, { key: task.id, props: { task, assistant, now } })
		}
		return h.div.attrs(sx(frame.root, styles.frame)).onMount(FollowLinks()).children(
			h.div.attrs(sx(styles.grid)).onMount(TrackWidth({ at: 640 }).pipe(Mount.map((wide) => PersonalAssistantMessage.ChangedWidth({ phone: !wide })))).children(
				h.div.attrs(sx(styles.side, !home && styles.hideSide)).children(Sidebar(h, {
					overview, workspace: model.workspace, now, query: model.query, searchOpen: model.searchOpen, bellOpen: model.bellOpen, phone,
					current: { task: task?.id, assistant: assistantId },
					onWorkspace: (workspace) => PersonalAssistantMessage.PickedWorkspace({ workspace }),
					onSearch: PersonalAssistantMessage.ClickedSearch(),
					onQuery: (query) => PersonalAssistantMessage.UpdatedSearch({ query }),
					onBell: (open) => PersonalAssistantMessage.ToggledBell({ open }),
					onStar: (assistant, on) => PersonalAssistantMessage.ToggledStar({ assistant, on }),
				})),
				h.div.attrs(sx(styles.main, home && styles.hide)).children(main()),
			),
			AgentConfirm(h, {}),
		)
	},
})

/** The root for a browser entry: the route comes from the Router the entry provides. */
export const PersonalAssistantApp = PersonalAssistantNoDeps.pipe(
	Component.provide(Layer.mergeAll(WatchOverview.layer, StarAssistant.layer).pipe(Layer.provideMerge(AssistantsLive))),
)

/** The whole app on its own in-memory Router, starting at `route` (the newest task by default). */
export const PersonalAssistant = PersonalAssistantApp.pipe(Component.provide((props: { readonly route?: PersonalAssistantRoute | undefined }) =>
	Router.memory({ routes: PersonalAssistantRoute, url: PersonalAssistantRoute.print(props.route ?? PersonalAssistantRoute.Home()) })))

