import { Command, Component, Router, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Layer, Option, Schema, Stream } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../agent/Agent.ts"
import { AgentConfirm } from "../../agent/AgentConfirm.ts"
import { Empty } from "../../kit/States.ts"
import { sx } from "../../Sx.ts"
import { clock, sampleNow } from "../shared/clock.ts"
import { frame, TemplateFrame } from "../shared/Frame.ts"
import { followLinks } from "../shared/links.ts"
import { me, SessionNotFound, SessionRefused, stateDot } from "./domain/Session.ts"
import { NewSessionPage } from "./pages/sessions/new/NewSessionPage.ts"
import { PullRequestPage } from "./pages/sessions/pull-request/PullRequestPage.ts"
import { SessionPage } from "./pages/sessions/SessionPage.ts"
import { SessionsPage } from "./pages/SessionsPage.ts"
import { ListSessions } from "./queries/ListSessions.ts"
import { CodingAgentRoute, newSessionHref, sessionHref, sessionsHref } from "./routes.ts"
import { Sessions, SessionsLive } from "./services/Sessions.ts"

// The coding agent's root: it holds the route and the clock, draws the app frame (every session in
// the sidebar with a live status dot) and picks the page. It owns the `Sessions` service's
// lifetime, so every page sees the same runner. `CodingAgentApp` reads the route from the Router
// you provide (main.ts provides the browser's); `CodingAgent` brings its own in-memory Router, for
// mounting inside another app or a docs page, and takes the route to start on.

export const CodingAgentMessage = UiSchema.TaggedEnum({
	ChangedRoute: { route: CodingAgentRoute },
	FollowedLink: { href: Schema.String },
	Ticked: { now: Schema.String },
	/** an agent opens a session by its id */
	RequestedOpenSession: { id: Schema.String },
	/** an agent starts a session on a task */
	RequestedStartSession: { repo: Schema.String, task: Schema.String },
	/** an agent answers the action a session is waiting on: a person confirms */
	RequestedAnswerGate: { session: Schema.String, approve: Schema.Boolean },
	SucceededStartTask: { id: Schema.String },
	FailedStartTask: { reason: Schema.String },
	SucceededAnswerGateForAgent: {},
	FailedAnswerGateForAgent: { reason: Schema.String },
})

/** The root's own write, for agents: start a session and open it. */
export class StartTask extends Command.Service<StartTask>()("coding-agent/StartTask", {
	args: { repo: Schema.String, task: Schema.String },
	success: CodingAgentMessage,
}) {
	static readonly layer = this.toLayer(Sessions.useSync((sessions) => (task) =>
		sessions.start(task).pipe(Effect.match({
			onSuccess: ({ id }) => CodingAgentMessage.SucceededStartTask({ id }),
			onFailure: ({ reason }) => CodingAgentMessage.FailedStartTask({ reason }),
		}))))
}

/** The root's answer to a gate, for agents; the session's stream shows the result. */
export class AnswerGateForAgent extends Command.Service<AnswerGateForAgent>()("coding-agent/AnswerGateForAgent", {
	args: { session: Schema.String, approve: Schema.Boolean },
	success: CodingAgentMessage,
}) {
	static readonly layer = this.toLayer(Sessions.useSync((sessions) => ({ session, approve }) =>
		Stream.runHead(sessions.watch(session)).pipe(
			Effect.flatMap(Option.match({
				onNone: () => Effect.fail(new SessionNotFound({ id: session })),
				onSome: (current) => current.gate?.state === "pending"
					? sessions.answerGate({ id: session, gate: current.gate.id, approve })
					: Effect.fail(new SessionRefused({ reason: "This session isn’t waiting on an answer." })),
			})),
			Effect.match({
				onSuccess: () => CodingAgentMessage.SucceededAnswerGateForAgent(),
				onFailure: (error) => CodingAgentMessage.FailedAnswerGateForAgent({ reason: error._tag === "SessionRefused" ? error.reason : "This session no longer exists." }),
			}),
		)))
}

const CodingAgentProps = Schema.Struct({ route: Schema.optional(CodingAgentRoute) })
const CodingAgentModel = Schema.Struct({ route: CodingAgentRoute, now: Schema.String, error: Schema.NullOr(Schema.String) })
type CodingAgentModel = typeof CodingAgentModel.Type

/** The time zone times show in. With sign-in, this comes from the person's settings. */
const timeZone = "America/Los_Angeles"

const FollowLinks = followLinks("CodingAgent/FollowLinks", CodingAgentRoute, (href) => CodingAgentMessage.FollowedLink({ href }))

const CodingAgentContract = Agent.contract({
	component: "CodingAgent",
	message: CodingAgentMessage,
	id: () => "coding-agent",
	label: () => "Coding agent",
	snapshot: {
		schema: Schema.Struct({ page: Schema.String, path: Schema.String }),
		from: (model: CodingAgentModel) => ({ page: model.route._tag, path: CodingAgentRoute.print(model.route) }),
	},
	actions: {
		RequestedOpenSession: { description: "Open a session by its id, such as reminders" },
		RequestedStartSession: { description: "Start a session: the repository and the task for the agent" },
		RequestedAnswerGate: {
			description: "Approve or deny the action a session's agent is waiting on",
			consequential: true,
			targetOf: (_model, _props, message: { readonly session: string }) => ({ session: message.session }),
		},
	},
})

const push = (route: CodingAgentRoute) => Router.push(CodingAgentRoute, route).pipe(Command.asNoop)

export const CodingAgentNoDeps = Html.component({
	name: "CodingAgent",
	props: CodingAgentProps,
	model: CodingAgentModel,
	message: CodingAgentMessage,
	queries: { sessions: { query: ListSessions, args: () => ({}) } },
}).make({
	init: ($) => ({ route: $.props.route ?? CodingAgentRoute.Sessions(), now: sampleNow, error: null }),
	subscriptions: ($) => [
		Router.subscription(CodingAgentRoute, $.model.route, (route) => CodingAgentMessage.ChangedRoute({ route })),
		clock((now) => CodingAgentMessage.Ticked({ now })),
		CodingAgentContract($),
	],
	update: {
		ChangedRoute: ($, { route }) => $.evolve({ route }),
		FollowedLink: ($, { href }) => Option.match(CodingAgentRoute.parse(href), { onNone: () => $.model, onSome: (route) => $.run(push(route)) }),
		Ticked: ($, { now }) => $.evolve({ now }),
		RequestedOpenSession: ($, { id }) => $.run(push(CodingAgentRoute.Session({ params: { id } }))),
		RequestedStartSession: ($, task) => $.run(StartTask.make(task)),
		SucceededStartTask: ($, { id }) => $.evolve({ error: null }).run(push(CodingAgentRoute.Session({ params: { id } }))),
		FailedStartTask: ($, { reason }) => $.evolve({ error: reason }),
		RequestedAnswerGate: ($, answer) => $.run(AnswerGateForAgent.make(answer)),
		SucceededAnswerGateForAgent: ($) => $.evolve({ error: null }),
		FailedAnswerGateForAgent: ($, { reason }) => $.evolve({ error: reason }),
	},
	view: (h, { route, now }) => {
		const sessions = AsyncResult.getOrElse(h.queries.sessions, () => [])
		const current = route._tag === "Session" || route._tag === "PullRequest" ? route.params.id : route._tag === "NewSession" ? "new" : route._tag === "Sessions" ? "all" : undefined
		return h.div.attrs(sx(frame.root)).onMount(FollowLinks()).children(
			TemplateFrame(h, {
				app: { name: "Workbench", mark: "W", href: sessionsHref() },
				agentId: "coding-agent-shell",
				account: { name: me.name, meta: me.meta },
				current,
				sections: [
					{ items: [
						{ id: "all", label: "All sessions", href: sessionsHref(), icon: "inbox" },
						{ id: "new", label: "New session", href: newSessionHref(), icon: "plus" },
					] },
					{ label: "Sessions", items: sessions.map((session) => ({ id: session.id, label: session.title, href: sessionHref(session.id), dot: stateDot(session) })) },
				],
				main: CodingAgentRoute.match(route, {
					Sessions: () => SessionsPage(h, { key: "sessions", props: { now } }),
					NewSession: () => NewSessionPage(h, { key: "new" }),
					Session: (route) => SessionPage(h, { key: CodingAgentRoute.printPath(route), props: { id: route.params.id, timeZone } }),
					PullRequest: (route) => PullRequestPage(h, { key: CodingAgentRoute.printPath(route), props: { id: route.params.id } }),
					NotFound: () => h.div.attrs(sx(frame.page)).children(Empty(h, {
						heading: "h2", title: "Page not found", hint: "This link doesn’t match any page in the workbench.",
						actions: [h.a.attrs({ href: sessionsHref() }).children("Go to sessions")],
					})),
				}),
			}),
			AgentConfirm(h, {}),
		)
	},
})

/** The root for a browser entry: the route comes from the Router the entry provides. */
export const CodingAgentApp = CodingAgentNoDeps.pipe(
	Component.provide(Layer.mergeAll(ListSessions.layer, StartTask.layer, AnswerGateForAgent.layer).pipe(Layer.provideMerge(SessionsLive))),
)

/** The whole app on its own in-memory Router, starting at `route` (the session list by default). */
export const CodingAgent = CodingAgentApp.pipe(Component.provide((props: { readonly route?: CodingAgentRoute | undefined }) =>
	Router.memory({ routes: CodingAgentRoute, url: CodingAgentRoute.print(props.route ?? CodingAgentRoute.Sessions()) })))
