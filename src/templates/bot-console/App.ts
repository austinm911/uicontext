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
import { AgentSidebar } from "./components/AgentSidebar.ts"
import { AgentPage } from "./pages/agents/AgentPage.ts"
import { NewAgentPage } from "./pages/new/NewAgentPage.ts"
import { PluginsPage } from "./pages/plugins/PluginsPage.ts"
import { WatchAgents } from "./queries/WatchAgents.ts"
import { BotConsoleRoute, homeHref, panelOf } from "./routes.ts"
import { AgentsLive } from "./services/Agents.ts"

// The bot console's root: a messaging app where every contact is an agent with a job. It holds the
// route, the clock and the search, draws the agent list beside the open conversation, and picks the
// page. It owns the `Agents` service's lifetime, so every page shares one console. On a phone the
// list is the home screen and a conversation is a page of its own.
//
// `BotConsoleApp` reads the route from the Router you provide (main.ts provides the browser's);
// `BotConsole` brings its own in-memory Router, for mounting inside another app or a docs page.

export const BotConsoleMessage = UiSchema.TaggedEnum({
	ChangedRoute: { route: BotConsoleRoute },
	FollowedLink: { href: Schema.String },
	Ticked: { now: Schema.String },
	UpdatedSearch: { query: Schema.String },
	ChangedWidth: { phone: Schema.Boolean },
	/** an agent opens a conversation, and what its panel shows */
	RequestedOpenAgent: { agent: Schema.String, panel: Schema.optional(Schema.Literals(["Overview", "Memory", "Skills"])) },
	RequestedNewAgent: {},
})

const BotConsoleProps = Schema.Struct({ route: Schema.optional(BotConsoleRoute) })
const BotConsoleModel = Schema.Struct({ route: BotConsoleRoute, now: Schema.String, query: Schema.String, phone: Schema.Boolean })
type BotConsoleModel = typeof BotConsoleModel.Type

const FollowLinks = followLinks("BotConsole/FollowLinks", BotConsoleRoute, (href) => BotConsoleMessage.FollowedLink({ href }))

const BotConsoleAgent = Agent.contract({
	component: "BotConsole",
	message: BotConsoleMessage,
	id: () => "bot-console",
	label: () => "Bot console",
	snapshot: {
		schema: Schema.Struct({ page: Schema.String, path: Schema.String }),
		from: (model: BotConsoleModel) => ({ page: model.route._tag, path: BotConsoleRoute.print(model.route) }),
	},
	actions: {
		RequestedOpenAgent: { description: "Open an agent's conversation by its id, with its panel on its overview, memory or skills" },
		RequestedNewAgent: { description: "Open the new-agent pane" },
		UpdatedSearch: { description: "Filter the agent list by name or status" },
	},
})

const push = (route: BotConsoleRoute) => Router.push(BotConsoleRoute, route).pipe(Command.asNoop)
const agentOf = (route: BotConsoleRoute) =>
	route._tag === "Agent" || route._tag === "Routine" || route._tag === "Memory" || route._tag === "Skills" ? route.params.agent : undefined

const phoneQuery = "@container console (max-width: 639px)"
const styles = stylex.create({
	frame: { containerName: "console", containerType: "inline-size" },
	root: { display: "grid", gridTemplateColumns: { default: "minmax(260px, 320px) minmax(0, 1fr)", [phoneQuery]: "minmax(0, 1fr)" },
		height: "100%", minHeight: 0, backgroundColor: color.panel },
	side: { minHeight: 0, minWidth: 0, borderInlineEndWidth: { default: 1, [phoneQuery]: 0 }, borderInlineEndStyle: "solid", borderInlineEndColor: color.line },
	main: { display: "flex", flexDirection: "column", minWidth: 0, minHeight: 0 },
	// a phone shows one: the list at home, the page anywhere else
	hideOnPhone: { display: { default: "flex", [phoneQuery]: "none" } },
	sideHideOnPhone: { display: { default: "block", [phoneQuery]: "none" } },
})

export const BotConsoleNoDeps = Html.component({
	name: "BotConsole",
	props: BotConsoleProps,
	model: BotConsoleModel,
	message: BotConsoleMessage,
	queries: { agents: { query: WatchAgents, args: () => ({}) } },
}).make({
	init: ($) => ({ route: $.props.route ?? BotConsoleRoute.Home(), now: sampleNow, query: "", phone: false }),
	subscriptions: ($) => [
		Router.subscription(BotConsoleRoute, $.model.route, (route) => BotConsoleMessage.ChangedRoute({ route })),
		clock((now) => BotConsoleMessage.Ticked({ now })),
		BotConsoleAgent($),
	],
	update: {
		ChangedRoute: ($, { route }) => $.evolve({ route }),
		FollowedLink: ($, { href }) => Option.match(BotConsoleRoute.parse(href), { onNone: () => $.model, onSome: (route) => $.run(push(route)) }),
		Ticked: ($, { now }) => $.evolve({ now }),
		UpdatedSearch: ($, { query }) => $.evolve({ query }),
		ChangedWidth: ($, { phone }) => $.evolve({ phone }),
		RequestedOpenAgent: ($, { agent, panel }) => $.run(push(
			panel === "Memory" ? BotConsoleRoute.Memory({ params: { agent } })
				: panel === "Skills" ? BotConsoleRoute.Skills({ params: { agent } })
				: BotConsoleRoute.Agent({ params: { agent } }),
		)),
		RequestedNewAgent: ($) => $.run(push(BotConsoleRoute.New())),
	},
	view: (h, { route, now, query, phone }) => {
		const result = h.queries.agents
		const agents = AsyncResult.getOrElse(result, () => [])
		const open = agentOf(route) ?? (route._tag === "Home" && !phone ? agents[0]?.id : undefined)
		const agent = agents.find((a) => a.id === open)
		const home = route._tag === "Home"
		const notFound = (title: string, hint: string) => Empty(h, { heading: "h2", title, hint, actions: [h.a.attrs({ href: homeHref }).children("See all agents")] })
		const main = () => {
			if (!AsyncResult.isSuccess(result)) return Skeleton(h, { label: "Loading", shape: "rows", count: 6 })
			switch (route._tag) {
				case "New": return NewAgentPage(h, { key: "new" })
				case "Plugins": return PluginsPage(h, { key: "plugins" })
				case "NotFound": return notFound("Page not found", "This link doesn't match any page in the console.")
				default:
					if (agent === undefined) return home ? notFound("No agents yet", "Make one to get started.") : notFound("This agent doesn't exist", "It may have been deleted, or the link is mistyped.")
					return AgentPage(h, { key: agent.id, props: { agent, agents, now, panel: panelOf(route) } })
			}
		}
		return h.div.attrs(sx(frame.root, styles.frame)).onMount(FollowLinks()).children(
			h.div.attrs(sx(styles.root)).onMount(TrackWidth({ at: 640 }).pipe(Mount.map((wide) => BotConsoleMessage.ChangedWidth({ phone: !wide })))).children(
				h.div.attrs(sx(styles.side, !home && styles.sideHideOnPhone)).children(
					AgentSidebar(h, {
						agents, loading: !AsyncResult.isSuccess(result), current: agent?.id, now, query,
						onQuery: (q) => BotConsoleMessage.UpdatedSearch({ query: q }), plugins: route._tag === "Plugins",
					}),
				),
				h.div.attrs(sx(styles.main, home && styles.hideOnPhone)).children(main()),
			),
			AgentConfirm(h, {}),
		)
	},
})

/** The root for a browser entry: the route comes from the Router the entry provides. */
export const BotConsoleApp = BotConsoleNoDeps.pipe(Component.provide(WatchAgents.layer.pipe(Layer.provideMerge(AgentsLive))))

/** The whole app on its own in-memory Router, starting at `route` (the agent list by default). */
export const BotConsole = BotConsoleApp.pipe(Component.provide((props: { readonly route?: BotConsoleRoute | undefined }) =>
	Router.memory({ routes: BotConsoleRoute, url: BotConsoleRoute.print(props.route ?? BotConsoleRoute.Home()) })))
