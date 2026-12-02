import { Command, Component, Router, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Layer, Option, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../agent/Agent.ts"
import { CommandMenu } from "../../kit/CommandMenu.ts"
import { trailOf } from "../../kit/PageTree.ts"
import { Empty } from "../../kit/States.ts"
import { sx } from "../../Sx.ts"
import { clock, clockStart } from "../shared/clock.ts"
import { frame, TemplateFrame } from "../shared/Frame.ts"
import { followLinks } from "../shared/links.ts"
import { PagesSidebar } from "./components/PagesSidebar.ts"
import { homePage, me } from "./domain/Doc.ts"
import { PagePage } from "./pages/pages/PagePage.ts"
import { TodayPage } from "./pages/today/TodayPage.ts"
import { TrashPage } from "./pages/trash/TrashPage.ts"
import { GetWorkspace } from "./queries/GetWorkspace.ts"
import { DocWorkspaceRoute, homeHref, todayHref, trashHref } from "./routes.ts"
import { DocsLive } from "./services/Docs.ts"

// The doc workspace's root: it holds the route and the clock, draws the app frame (the page tree in
// the sidebar, then the trash) and picks the page. It owns the `Docs` service's lifetime, so every
// screen shares one workspace. Mod+K is the quick switcher: any page by its title, or today's note. `DocWorkspaceApp` reads the route from the Router you provide
// (main.ts provides the browser's); `DocWorkspace` brings its own in-memory Router, for mounting
// inside another app or a docs page, and takes the route to start on.

export const DocWorkspaceMessage = UiSchema.TaggedEnum({
	ChangedRoute: { route: DocWorkspaceRoute },
	FollowedLink: { href: Schema.String },
	Ticked: { now: Schema.String },
	/** an agent opens a page by its id ("p-spec") */
	RequestedOpenPage: { id: Schema.String },
	/** an agent opens the trash */
	RequestedOpenTrash: {},
	/** a page or today's note, from the quick switcher */
	RequestedCommand: { id: Schema.String },
})

const DocWorkspaceProps = Schema.Struct({
	route: Schema.optional(DocWorkspaceRoute),
	/** who is signed in, for the sidebar; the sample person when left out */
	account: Schema.optional(Schema.Struct({ name: Schema.String, meta: Schema.String })),
})
const DocWorkspaceModel = Schema.Struct({ route: DocWorkspaceRoute, now: Schema.String })
type DocWorkspaceModel = typeof DocWorkspaceModel.Type

const FollowLinks = followLinks("DocWorkspace/FollowLinks", DocWorkspaceRoute, (href) => DocWorkspaceMessage.FollowedLink({ href }))

const DocWorkspaceAgent = Agent.contract({
	component: "DocWorkspace",
	message: DocWorkspaceMessage,
	id: () => "doc-workspace",
	label: () => "Doc workspace",
	snapshot: {
		schema: Schema.Struct({ page: Schema.String, path: Schema.String }),
		from: (model: DocWorkspaceModel) => ({ page: model.route._tag, path: DocWorkspaceRoute.print(model.route) }),
	},
	actions: {
		RequestedOpenPage: { description: "Open a page by its id, such as p-spec" },
		RequestedOpenTrash: { description: "Show the pages in the trash" },
	},
})

const push = (route: DocWorkspaceRoute) => Router.push(DocWorkspaceRoute, route).pipe(Command.asNoop)

export const DocWorkspaceNoDeps = Html.component({
	name: "DocWorkspace",
	props: DocWorkspaceProps,
	model: DocWorkspaceModel,
	message: DocWorkspaceMessage,
	queries: { workspace: { query: GetWorkspace, args: () => ({}) } },
}).make({
	init: ($) => ({ route: $.props.route ?? DocWorkspaceRoute.Home(), now: clockStart }),
	subscriptions: ($) => [
		Router.subscription(DocWorkspaceRoute, $.model.route, (route) => DocWorkspaceMessage.ChangedRoute({ route })),
		clock((now) => DocWorkspaceMessage.Ticked({ now })),
		DocWorkspaceAgent($),
	],
	update: {
		ChangedRoute: ($, { route }) => $.evolve({ route }),
		Ticked: ($, { now }) => $.evolve({ now }),
		FollowedLink: ($, { href }) => Option.match(DocWorkspaceRoute.parse(href), { onNone: () => $.model, onSome: (route) => $.run(push(route)) }),
		RequestedOpenPage: ($, { id }) => $.run(push(DocWorkspaceRoute.Page({ params: { id } }))),
		RequestedOpenTrash: ($) => $.run(push(DocWorkspaceRoute.Trash())),
		RequestedCommand: ($, { id }) => $.run(push(id === "today"
			? DocWorkspaceRoute.Today()
			: id === "trash" ? DocWorkspaceRoute.Trash() : DocWorkspaceRoute.Page({ params: { id: id.replace(/^page:/u, "") } }))),
	},
	view: (h, { route, now }) => {
		const trashed = AsyncResult.isSuccess(h.queries.workspace) ? h.queries.workspace.value.trashed : undefined
		const pages = AsyncResult.isSuccess(h.queries.workspace) ? h.queries.workspace.value.pages : []
		const switcher = CommandMenu(h, {
			key: "switcher",
			props: {
				label: "Go to a page",
				agentId: "doc-workspace-switcher",
				placeholder: "Go to a page…",
				commands: [
					{ id: "today", label: "Today’s note", group: "Go to", keywords: ["daily", "journal", "date"] },
					{ id: "trash", label: "Trash", group: "Go to" },
					...pages.map((page) => {
						const trail = trailOf(pages, page.id).slice(0, -1).map((c) => c.label).join(" / ")
						return {
							id: `page:${page.id}`, label: page.title || "Untitled", group: "Pages",
							...(trail === "" ? {} : { hint: trail }),
							...(page.icon === undefined ? {} : { glyph: { _tag: "Text" as const, text: page.icon } }),
						}
					}),
				],
			},
			onEmit: { RequestedCommand: ({ id }) => DocWorkspaceMessage.RequestedCommand({ id }), Searched: () => undefined, Opened: () => undefined, Closed: () => undefined },
		})
		const current = route._tag === "Page" ? route.params.id : route._tag === "Home" ? homePage : null
		return h.div.attrs(sx(frame.root)).onMount(FollowLinks()).children(switcher, TemplateFrame(h, {
			app: { name: "Fieldnotes", mark: "F", href: homeHref() },
			agentId: "doc-workspace-shell",
			account: h.props.account ?? { name: me.name, meta: "Product" },
			current: route._tag === "Trash" ? "trash" : route._tag === "Today" || (route._tag === "Page" && route.params.id.startsWith("daily-")) ? "today" : undefined,
			sidebarTop: PagesSidebar(h, { props: { current } }),
			sections: [{ items: [
				{ id: "today", label: "Today", href: todayHref(), icon: "calendar" },
				{ id: "trash", label: "Trash", href: trashHref(), icon: "trash", count: trashed === 0 ? undefined : trashed },
			] }],
			main: DocWorkspaceRoute.match(route, {
				Home: () => PagePage(h, { key: `page:${homePage}`, props: { id: homePage, now } }),
				Page: (route) => PagePage(h, { key: `page:${route.params.id}`, props: { id: route.params.id, now } }),
				Trash: () => TrashPage(h, { key: "trash" }),
				Today: () => TodayPage(h, { key: "today" }),
				NotFound: () => h.div.attrs(sx(frame.page)).children(Empty(h, {
					heading: "h2", title: "Page not found", hint: "This link doesn’t match any page in the workspace.",
					actions: [h.a.attrs({ href: homeHref() }).children("Go to the start page")],
				})),
			}),
		}))
	},
})

/** The root for a browser entry: the route comes from the Router the entry provides. */
export const DocWorkspaceApp = DocWorkspaceNoDeps.pipe(
	Component.provide(GetWorkspace.layer.pipe(Layer.provideMerge(DocsLive))),
)

/** The whole app on its own in-memory Router, starting at `route` (the start page by default). */
export const DocWorkspace = DocWorkspaceApp.pipe(Component.provide((props: { readonly route?: DocWorkspaceRoute | undefined }) =>
	Router.memory({ routes: DocWorkspaceRoute, url: DocWorkspaceRoute.print(props.route ?? DocWorkspaceRoute.Home()) })))
