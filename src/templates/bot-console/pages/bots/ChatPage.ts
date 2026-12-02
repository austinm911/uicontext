import { Command, Component, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../../../agent/Agent.ts"
import { Button } from "../../../../Button.ts"
import { accepted, Outcome, pending, refused } from "../../../../domain/Outcome.ts"
import { Composer } from "../../../../kit/Composer.ts"
import { ComputerView } from "../../../../kit/Computer.ts"
import { ConversationViewport } from "../../../../kit/ConversationViewport.ts"
import { Empty, Skeleton } from "../../../../kit/States.ts"
import { Steps } from "../../../../kit/Steps.ts"
import { sx } from "../../../../Sx.ts"
import { color, font, space } from "../../../../tokens.stylex.ts"
import { frame, PageBar, TemplateIcon } from "../../../shared/Frame.ts"
import { Transcript } from "../../components/Transcript.ts"
import { Bot, type ChatEntry, timeZone } from "../../domain/Bot.ts"
import { screenImage } from "../../domain/screen.ts"
import { WatchSession } from "../../queries/WatchSession.ts"
import { botHref } from "../../routes.ts"
import { Bots, BotsLive } from "../../services/Bots.ts"

// `/bots/:bot`: talk to a bot and watch it work. The conversation on the start side, each reply with
// the steps and tool calls behind it; the bot's computer on the end side, live, with what it's doing
// now. A person can take control of the computer (a sign-in, a captcha) and hand it back. On a
// narrow frame the two panes become tabs.

export const ChatPageMessage = UiSchema.TaggedEnum({
	SentComposer: { text: Schema.String, request: Schema.optional(Schema.String) },
	/** an agent's shortcut to the composer */
	RequestedSend: { text: Schema.String },
	ClickedSuggestion: { text: Schema.String },
	RequestedStopComposer: {},
	ClickedStop: {},
	RequestedTakeControlComputer: {},
	RequestedReturnControlComputer: {},
	ChosePane: { pane: Schema.Literals(["chat", "computer"]) },
	SucceededSendMessage: { request: Schema.String },
	FailedSendMessage: { request: Schema.String, reason: Schema.String },
	CompletedChangeControl: { request: Schema.String },
})
type ChatPageMessage = typeof ChatPageMessage.Type

export class SendMessage extends Command.Service<SendMessage>()("bot-console/SendMessage", {
	args: { bot: Schema.String, text: Schema.String, request: Schema.String },
	success: ChatPageMessage,
}) {
	static readonly layer = this.toLayer(Bots.useSync((bots) => ({ bot, text, request }) =>
		bots.send(bot, text).pipe(Effect.match({
			onSuccess: () => ChatPageMessage.SucceededSendMessage({ request }),
			onFailure: (error) => ChatPageMessage.FailedSendMessage({ request, reason: error._tag === "BotRefused" ? error.reason : "This bot no longer exists." }),
		}))))
}

export class StopRun extends Command.Service<StopRun>()("bot-console/StopRun", {
	args: { bot: Schema.String },
}) {
	static readonly layer = this.toLayer(Bots.useSync((bots) => ({ bot }) => bots.stop(bot)))
}

export class ChangeControl extends Command.Service<ChangeControl>()("bot-console/ChangeControl", {
	args: { bot: Schema.String, who: Schema.Literals(["person", "agent"]), request: Schema.String },
	success: ChatPageMessage,
}) {
	static readonly layer = this.toLayer(Bots.useSync((bots) => ({ bot, who, request }) =>
		bots.control(bot, who).pipe(Effect.match({
			onSuccess: () => ChatPageMessage.CompletedChangeControl({ request }),
			onFailure: () => ChatPageMessage.CompletedChangeControl({ request }),
		}))))
}

const narrow = "@container (max-width: 900px)"
const styles = stylex.create({
	split: { display: "grid", gridTemplateColumns: { default: "minmax(0, 1fr) minmax(320px, 400px)", [narrow]: "minmax(0, 1fr)" },
		flexGrow: 1, minHeight: 0 },
	chat: { display: { default: "flex", [narrow]: "none" }, flexDirection: "column", minWidth: 0, minHeight: 0 },
	side: { display: { default: "flex", [narrow]: "none" }, flexDirection: "column", gap: space.lg, minWidth: 0, minHeight: 0, overflowY: "auto",
		padding: space.lg, borderInlineStartWidth: { default: 1, [narrow]: 0 }, borderInlineStartStyle: "solid", borderInlineStartColor: color.line,
		backgroundColor: color.app },
	shown: { display: "flex" },
	viewport: { display: "grid", flexGrow: 1, minHeight: 0 },
	composer: { flexShrink: 0, width: "100%", maxWidth: 760, marginInline: "auto", boxSizing: "border-box",
		paddingInline: { default: space.xl, "@container (max-width: 640px)": space.md }, paddingBottom: space.lg, paddingTop: space.xs },
	tabs: { display: { default: "none", [narrow]: "inline-flex" } },
	sideHead: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.sm, margin: 0, fontSize: font.sm, fontWeight: 600, color: color.fg },
	quiet: { margin: 0, color: color.muted, fontSize: font.sm, lineHeight: 1.5 },
	hello: { display: "flex", flexDirection: "column", alignItems: "center", gap: space.lg, paddingBlock: 64, paddingInline: space.xl, textAlign: "center" },
	helloTitle: { margin: 0, fontSize: font.xl, fontWeight: 600, letterSpacing: "-0.01em", color: color.fg },
	suggestions: { display: "flex", flexWrap: "wrap", justifyContent: "center", gap: space.sm, maxWidth: 560 },
	loading: { padding: space.xl },
})

const ChatPageProps = Schema.Struct({ bot: Bot, now: Schema.String })
type ChatPageProps = typeof ChatPageProps.Type
const ChatPageModel = Schema.Struct({
	pane: Schema.Literals(["chat", "computer"]),
	/** the latest send, for the composer: it keeps the draft until the app accepts it */
	outcome: Schema.NullOr(Outcome),
	control: Schema.NullOr(Outcome),
	seq: Schema.Number,
})
type ChatPageModel = typeof ChatPageModel.Type

const suggestionsFor = (bot: Bot) => bot.id === "ledger"
	? ["Which invoices are due this week?", "Draft a reminder for Brightline"]
	: bot.id === "relay"
		? ["Summarize today's open tickets", "Draft a reply to the oldest ticket"]
		: ["Brief me on Kestrel Labs", "What changed in Northwind's pricing?", "Compare Northwind and Brightline"]

const ChatAgent = Agent.contract({
	component: "BotChat",
	message: ChatPageMessage,
	id: (props: ChatPageProps) => `bot-console-chat:${props.bot.id}`,
	label: (_model: ChatPageModel, props: ChatPageProps) => `Chat with ${props.bot.name}`,
	snapshot: {
		schema: Schema.Struct({ bot: Schema.String, pane: Schema.String }),
		from: (model, props) => ({ bot: props.bot.name, pane: model.pane }),
	},
	actions: {
		RequestedSend: { description: "Send the bot a message, as the person would from the composer" },
		ClickedStop: { description: "Stop the reply the bot is writing" },
		ChosePane: { description: "Show the chat or the computer on a narrow screen" },
	},
})

const send = ($: { readonly model: ChatPageModel; readonly props: ChatPageProps }, text: string, request?: string) => {
	const id = request ?? `send-${$.model.seq + 1}`
	return { id, run: SendMessage.make({ bot: $.props.bot.id, text, request: id }) }
}

export const ChatPageNoDeps = Html.component({
	name: "ChatPage",
	props: ChatPageProps,
	model: ChatPageModel,
	message: ChatPageMessage,
	queries: { session: { query: WatchSession, args: ({ props }) => ({ bot: props.bot.id }) } },
	restore: (model) => ({ ...model, outcome: null, control: null }),
}).make({
	init: () => ({ pane: "chat", outcome: null, control: null, seq: 0 }),
	subscriptions: ($) => [ChatAgent($)],
	update: {
		SentComposer: ($, { text, request }) => {
			const { id, run } = send($, text, request)
			return $.evolve({ outcome: pending(id), seq: (n) => n + 1, pane: "chat" }).run(run)
		},
		RequestedSend: ($, { text }) => {
			const { id, run } = send($, text)
			return $.evolve({ outcome: pending(id), seq: (n) => n + 1 }).run(run)
		},
		ClickedSuggestion: ($, { text }) => {
			const { id, run } = send($, text)
			return $.evolve({ outcome: pending(id), seq: (n) => n + 1 }).run(run)
		},
		SucceededSendMessage: ($, { request }) => $.evolve({ outcome: accepted(request) }),
		FailedSendMessage: ($, { request, reason }) => $.evolve({ outcome: refused(request, reason) }),
		RequestedStopComposer: ($) => $.run(StopRun.make({ bot: $.props.bot.id })),
		ClickedStop: ($) => $.run(StopRun.make({ bot: $.props.bot.id })),
		RequestedTakeControlComputer: ($) => $.evolve({ control: pending("take") }).run(ChangeControl.make({ bot: $.props.bot.id, who: "person", request: "take" })),
		RequestedReturnControlComputer: ($) => $.evolve({ control: pending("return") }).run(ChangeControl.make({ bot: $.props.bot.id, who: "agent", request: "return" })),
		CompletedChangeControl: ($, { request }) => $.evolve({ control: accepted(request) }),
		ChosePane: ($, { pane }) => $.evolve({ pane }),
	},
	view: (h, model) => {
		const { bot, now } = h.props
		const result = h.queries.session
		const session = AsyncResult.isSuccess(result) ? result.value : undefined
		const entries: ReadonlyArray<ChatEntry> = session?.entries ?? []
		const running = session?.running === true
		const latest = [...entries].reverse().find((e): e is Extract<ChatEntry, { _tag: "Reply" }> => e._tag === "Reply")
		const screen = session?.screen
		const tab = (pane: "chat" | "computer", label: string) => h.button.key(pane).attrs({
			type: "button", "aria-pressed": String(model.pane === pane), ...sx(frame.segment, model.pane === pane && frame.segmentOn),
		}).on("click", ChatPageMessage.ChosePane({ pane })).children(label)
		const chat = AsyncResult.isFailure(result)
			? Empty(h, { heading: "h2", title: "This bot isn't available", hint: "It may have been removed." })
			: session === undefined
				? h.div.attrs(sx(styles.loading)).children(Skeleton(h, { label: "Loading the conversation", shape: "rows", count: 4 }))
				: entries.length === 0
					? h.div.attrs(sx(styles.hello)).children(
						h.h2.attrs(sx(styles.helloTitle)).children(`What should ${bot.name} do?`),
						h.p.attrs(sx(styles.quiet)).children(bot.role),
						h.div.attrs(sx(styles.suggestions)).children(suggestionsFor(bot).map((text) =>
							Button(h, { size: "sm" }).key(text).on("click", ChatPageMessage.ClickedSuggestion({ text })).children(text))),
					)
					: ConversationViewport(h, { key: bot.id, props: { label: `Conversation with ${bot.name}` },
						slots: { content: Transcript(h, { bot, entries, now, stop: ChatPageMessage.ClickedStop() }) } })
		return h.div.attrs(sx(frame.page)).children(
			PageBar(h, {
				trail: [{ label: "Bots" }, { label: bot.name }],
				actions: [
					h.div.attrs({ role: "group", "aria-label": "Show", ...sx(frame.segmented, styles.tabs) }).children(tab("chat", "Chat"), tab("computer", "Computer")),
					h.a.attrs({ href: botHref("Settings", bot.id), "aria-label": `${bot.name} settings`, title: "Settings", ...sx(frame.segment) }).children(TemplateIcon(h, "settings")),
				],
			}),
			h.div.attrs(sx(styles.split)).children(
				h.section.attrs({ "aria-label": "Chat", ...sx(styles.chat, model.pane === "chat" && styles.shown) }).children(
					h.div.attrs(sx(styles.viewport)).children(chat),
					h.div.attrs(sx(styles.composer)).children(Composer(h, {
						key: bot.id,
						props: { label: `Message ${bot.name}`, placeholder: `Ask ${bot.name} to do something…`, running, outcome: model.outcome, agentId: `bot-console-composer:${bot.id}` },
						onEmit: {
							Sent: ({ text, request }) => ChatPageMessage.SentComposer(request === undefined ? { text } : { text, request }),
							Attached: () => undefined,
							RequestedStop: () => ChatPageMessage.RequestedStopComposer(),
						},
					})),
				),
				h.aside.attrs({ "aria-label": `${bot.name}'s computer`, ...sx(styles.side, model.pane === "computer" && styles.shown) }).children(
					screen === undefined
						? Skeleton(h, { label: "Connecting to the computer", shape: "block" })
						: ComputerView(h, {
							key: bot.id,
							props: {
								id: bot.id, label: `${bot.name}'s screen`, agentId: `bot-console-computer:${bot.id}`,
								source: { _tag: "Image", src: screenImage(screen) }, state: screen.state, control: screen.control,
								...(screen.url === undefined ? {} : { url: screen.url }),
								...(screen.activity === undefined ? {} : { activity: screen.activity }),
								can: ["take", "return"], timeZone, locale: "en-US", aspect: "16/10", outcome: model.control,
							},
							onEmit: {
								RequestedTakeControl: () => ChatPageMessage.RequestedTakeControlComputer(),
								RequestedReturnControl: () => ChatPageMessage.RequestedReturnControlComputer(),
								RequestedStartRecording: () => undefined,
								RequestedStopRecording: () => undefined,
								RequestedReconnect: () => undefined,
								RequestedAction: () => undefined,
							},
						}),
					h.h2.attrs(sx(styles.sideHead)).children(running ? "Working on it" : "Last run"),
					latest === undefined || latest.steps.length === 0
						? h.p.attrs(sx(styles.quiet)).children(running ? "Planning…" : `${bot.name} hasn't run anything yet. Send a message to start.`)
						: Steps(h, { steps: latest.steps, label: running ? `What ${bot.name} is doing` : `What ${bot.name} did last` }),
				),
			),
		)
	},
})

export const ChatPage = ChatPageNoDeps.pipe(Component.provide(
	Layer.mergeAll(WatchSession.layer, SendMessage.layer, StopRun.layer, ChangeControl.layer).pipe(Layer.provide(BotsLive)),
))
