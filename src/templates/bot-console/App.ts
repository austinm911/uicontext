import { Command, Component, Router, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Layer, Option, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../agent/Agent.ts"
import { AgentConfirm } from "../../agent/AgentConfirm.ts"
import { Empty, Skeleton } from "../../kit/States.ts"
import { sx } from "../../Sx.ts"
import { clock, sampleNow } from "../shared/clock.ts"
import { frame, TemplateFrame } from "../shared/Frame.ts"
import { followLinks } from "../shared/links.ts"
import { BotList } from "./components/BotList.ts"
import { type Bot, BotsTag, me } from "./domain/Bot.ts"
import { ChatPage } from "./pages/bots/ChatPage.ts"
import { MemoryImportPage } from "./pages/bots/memory/import/MemoryImportPage.ts"
import { MemoryPage } from "./pages/bots/memory/MemoryPage.ts"
import { RoutinesPage } from "./pages/bots/routines/RoutinesPage.ts"
import { BotSettingsPage } from "./pages/bots/settings/BotSettingsPage.ts"
import { SkillsPage } from "./pages/bots/skills/SkillsPage.ts"
import { ListBots } from "./queries/ListBots.ts"
import { BotConsoleRoute, type BotPage, botHref } from "./routes.ts"
import { Bots, BotsLive } from "./services/Bots.ts"

// The bot console's root: it holds the route and the clock, draws the frame (the bots with their
// primary star, and the current bot's pages) and picks the page. It owns the `Bots` service's
// lifetime, so every page shares one console. `BotConsoleApp` reads the route from the Router you
// provide (main.ts provides the browser's); `BotConsole` brings its own in-memory Router, for
// mounting inside another app or a docs page, and takes the route to start on.

export const BotConsoleMessage = UiSchema.TaggedEnum({
	ChangedRoute: { route: BotConsoleRoute },
	FollowedLink: { href: Schema.String },
	Ticked: { now: Schema.String },
	ClickedStar: { bot: Schema.String },
	CompletedMakePrimary: { bot: Schema.String },
	/** an agent opens one of a bot's pages */
	RequestedOpenBot: { bot: Schema.String, page: Schema.optional(Schema.Literals(["Chat", "Skills", "Routines", "Memory", "MemoryImport", "Settings"])) },
	/** an agent makes a bot the primary one */
	RequestedPrimary: { bot: Schema.String },
})

/** The root's own write of the primary bot, from the sidebar's star. */
export class MakePrimary extends Command.Service<MakePrimary>()("bot-console/MakePrimary", {
	args: { bot: Schema.String },
	success: BotConsoleMessage,
	invalidates: () => [BotsTag],
}) {
	static readonly layer = this.toLayer(Bots.useSync((bots) => ({ bot }) =>
		bots.makePrimary(bot).pipe(Effect.match({
			onSuccess: () => BotConsoleMessage.CompletedMakePrimary({ bot }),
			onFailure: () => BotConsoleMessage.CompletedMakePrimary({ bot }),
		}))))
}

const BotConsoleProps = Schema.Struct({ route: Schema.optional(BotConsoleRoute) })
const BotConsoleModel = Schema.Struct({ route: BotConsoleRoute, now: Schema.String, starring: Schema.NullOr(Schema.String) })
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
		RequestedOpenBot: { description: "Open a bot's chat, skills, routines, memory, memory import or settings page by the bot's id (scout, ledger, relay)" },
		RequestedPrimary: { description: "Make a bot the primary one by its id" },
	},
})

const push = (route: BotConsoleRoute) => Router.push(BotConsoleRoute, route).pipe(Command.asNoop)
const botOf = (route: BotConsoleRoute) => (route._tag === "Home" || route._tag === "NotFound" ? undefined : route.params.bot)

export const BotConsoleNoDeps = Html.component({
	name: "BotConsole",
	props: BotConsoleProps,
	model: BotConsoleModel,
	message: BotConsoleMessage,
	queries: { bots: { query: ListBots, args: () => ({}) } },
	restore: (model) => ({ ...model, starring: null }),
}).make({
	init: ($) => ({ route: $.props.route ?? BotConsoleRoute.Home(), now: sampleNow, starring: null }),
	subscriptions: ($) => [
		Router.subscription(BotConsoleRoute, $.model.route, (route) => BotConsoleMessage.ChangedRoute({ route })),
		clock((now) => BotConsoleMessage.Ticked({ now })),
		BotConsoleAgent($),
	],
	update: {
		ChangedRoute: ($, { route }) => $.evolve({ route }),
		FollowedLink: ($, { href }) => Option.match(BotConsoleRoute.parse(href), { onNone: () => $.model, onSome: (route) => $.run(push(route)) }),
		Ticked: ($, { now }) => $.evolve({ now }),
		ClickedStar: ($, { bot }) => {
			if ($.model.starring !== null) return $.model
			const step = $.evolve({ starring: bot }).run(MakePrimary.make({ bot }).pipe(Command.afterRefetch("3 seconds")))
			// at `/`, the page shows the primary bot: keep the one on screen when the star moves
			const shown = AsyncResult.getOrElse($.queries.bots, () => []).find((b) => b.primary)?.id
			return $.model.route._tag === "Home" && shown !== undefined ? step.run(push(BotConsoleRoute.Chat({ params: { bot: shown } }))) : step
		},
		RequestedPrimary: ($, { bot }) => $.evolve({ starring: bot }).run(MakePrimary.make({ bot }).pipe(Command.afterRefetch("3 seconds"))),
		CompletedMakePrimary: ($) => $.evolve({ starring: null }),
		RequestedOpenBot: ($, { bot, page }) => $.run(push(BotConsoleRoute[page ?? "Chat"]({ params: { bot } }))),
	},
	view: (h, { route, now, starring }) => {
		const result = h.queries.bots
		const bots: ReadonlyArray<Bot> = AsyncResult.getOrElse(result, () => [])
		const id = botOf(route) ?? bots.find((b) => b.primary)?.id
		const bot = bots.find((b) => b.id === id)
		const page: BotPage | undefined = route._tag === "Home" ? "Chat" : route._tag === "NotFound" ? undefined : route._tag
		const notFound = (title: string, hint: string) => h.div.attrs(sx(frame.page)).children(Empty(h, {
			heading: "h2", title, hint, actions: [h.a.attrs({ href: BotConsoleRoute.print(BotConsoleRoute.Home()) }).children("Go to your primary bot")],
		}))
		const main = () => {
			if (!AsyncResult.isSuccess(result)) return h.div.attrs(sx(frame.page)).children(Skeleton(h, { label: "Loading bots", shape: "rows", count: 6 }))
			if (page === undefined) return notFound("Page not found", "This link doesn't match any page in the console.")
			if (bot === undefined) return notFound("This bot doesn't exist", "It may have been removed, or the link is mistyped.")
			const key = `${page}:${bot.id}`
			switch (page) {
				case "Chat": return ChatPage(h, { key, props: { bot, now } })
				case "Skills": return SkillsPage(h, { key, props: { bot } })
				case "Routines": return RoutinesPage(h, { key, props: { bot } })
				case "Memory": return MemoryPage(h, { key, props: { bot } })
				case "MemoryImport": return MemoryImportPage(h, { key, props: { bot } })
				case "Settings": return BotSettingsPage(h, { key, props: { bot } })
			}
		}
		return h.div.attrs(sx(frame.root)).onMount(FollowLinks()).children(
			TemplateFrame(h, {
				app: { name: "Operators", mark: "O", href: BotConsoleRoute.print(BotConsoleRoute.Home()) },
				agentId: "bot-console-shell",
				account: { name: me.name, meta: me.meta },
				current: page,
				sidebarTop: BotList(h, { bots, current: bot?.id, href: (b) => botHref("Chat", b), star: (b) => BotConsoleMessage.ClickedStar({ bot: b }), starring }),
				sections: bot === undefined ? [] : [{
					label: bot.name,
					items: [
						{ id: "Chat", label: "Chat", href: botHref("Chat", bot.id), icon: "chat" as const },
						{ id: "Skills", label: "Skills", href: botHref("Skills", bot.id), icon: "spark" as const },
						{ id: "Routines", label: "Routines", href: botHref("Routines", bot.id), icon: "clock" as const },
						{ id: page === "MemoryImport" ? "MemoryImport" : "Memory", label: "Memory", href: botHref("Memory", bot.id), icon: "brain" as const },
						{ id: "Settings", label: "Settings", href: botHref("Settings", bot.id), icon: "settings" as const },
					],
				}],
				main: main(),
			}),
			AgentConfirm(h, {}),
		)
	},
})

/** The root for a browser entry: the route comes from the Router the entry provides. */
export const BotConsoleApp = BotConsoleNoDeps.pipe(
	Component.provide(Layer.mergeAll(ListBots.layer, MakePrimary.layer).pipe(Layer.provideMerge(BotsLive))),
)

/** The whole app on its own in-memory Router, starting at `route` (the primary bot's chat by default). */
export const BotConsole = BotConsoleApp.pipe(Component.provide((props: { readonly route?: BotConsoleRoute | undefined }) =>
	Router.memory({ routes: BotConsoleRoute, url: BotConsoleRoute.print(props.route ?? BotConsoleRoute.Home()) })))
