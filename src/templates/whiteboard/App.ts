import { Command, Component, Router, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Layer, Option, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../agent/Agent.ts"
import { Empty, Skeleton } from "../../kit/States.ts"
import { sx } from "../../Sx.ts"
import { clock, sampleNow } from "../shared/clock.ts"
import { frame } from "../shared/Frame.ts"
import { followLinks } from "../shared/links.ts"
import { BoardPage } from "./pages/BoardPage.ts"
import { GetBoard } from "./queries/GetBoard.ts"
import { BoardRoute } from "./routes.ts"
import { BoardsLive } from "./services/Boards.ts"

// The whiteboard's root: it holds the route and the clock, loads the board and shows it, opened on a
// section when the link names one. `WhiteboardApp` reads the route from the Router you provide;
// `Whiteboard` brings its own in-memory Router, for mounting inside another app or a docs page.

const WhiteboardMessage = UiSchema.TaggedEnum({
	ChangedRoute: { route: BoardRoute },
	FollowedLink: { href: Schema.String },
	Ticked: { now: Schema.String },
	RequestedOpenSection: { section: Schema.String },
})

const WhiteboardModel = Schema.Struct({ route: BoardRoute, now: Schema.String })
type WhiteboardModel = typeof WhiteboardModel.Type

const BOARD = "retro"
const FollowLinks = followLinks("Whiteboard/FollowLinks", BoardRoute, (href) => WhiteboardMessage.FollowedLink({ href }))
const push = (route: BoardRoute) => Router.push(BoardRoute, route).pipe(Command.asNoop)

const WhiteboardAgent = Agent.contract({
	component: "Whiteboard",
	message: WhiteboardMessage,
	id: () => "whiteboard",
	label: () => "Whiteboard",
	snapshot: { schema: Schema.Struct({ path: Schema.String }), from: (model: WhiteboardModel) => ({ path: BoardRoute.print(model.route) }) },
	actions: { RequestedOpenSection: { description: "Bring a section of the board into view by its frame id: well, improve, actions or flow" } },
})

export const WhiteboardNoDeps = Html.component({
	name: "Whiteboard",
	props: Schema.Struct({ route: Schema.optional(BoardRoute) }),
	model: WhiteboardModel,
	message: WhiteboardMessage,
	queries: { board: { query: GetBoard, args: () => ({ id: BOARD }) } },
}).make({
	init: ($) => ({ route: $.props.route ?? BoardRoute.Board({ search: {} }), now: sampleNow }),
	subscriptions: ($) => [
		Router.subscription(BoardRoute, $.model.route, (route) => WhiteboardMessage.ChangedRoute({ route })),
		clock((now) => WhiteboardMessage.Ticked({ now })),
		WhiteboardAgent($),
	],
	update: {
		ChangedRoute: ($, { route }) => $.evolve({ route }),
		FollowedLink: ($, { href }) => Option.match(BoardRoute.parse(href), { onNone: () => $.model, onSome: (route) => $.run(push(route)) }),
		Ticked: ($, { now }) => $.evolve({ now }),
		RequestedOpenSection: ($, { section }) => $.run(push(BoardRoute.Board({ search: { section } }))),
	},
	view: (h, { route, now }) => {
		const result = h.queries.board
		const body = route._tag === "NotFound"
			? h.div.attrs(sx(frame.page)).children(Empty(h, { heading: "h2", title: "Page not found", hint: "This link doesn't match the board.", actions: [h.a.attrs({ href: BoardRoute.print(BoardRoute.Board({ search: {} })) }).children("Open the board")] }))
			: AsyncResult.isSuccess(result)
				? BoardPage(h, { key: result.value.id, props: { initialBoard: result.value, now, ...(route.search.section !== undefined && { section: route.search.section }) } })
				: AsyncResult.isFailure(result)
					? h.div.attrs(sx(frame.page)).children(Empty(h, { heading: "h2", title: "This board didn't open", hint: "Check your connection and reload the page." }))
					: h.div.attrs(sx(frame.page)).children(Skeleton(h, { label: "Opening the board", shape: "block" }))
		return h.div.attrs(sx(frame.root)).onMount(FollowLinks()).children(body)
	},
})

export const WhiteboardApp = WhiteboardNoDeps.pipe(Component.provide(GetBoard.layer.pipe(Layer.provideMerge(BoardsLive))))

export const Whiteboard = WhiteboardApp.pipe(Component.provide((props: { readonly route?: BoardRoute | undefined }) =>
	Router.memory({ routes: BoardRoute, url: BoardRoute.print(props.route ?? BoardRoute.Board({ search: {} })) })))
