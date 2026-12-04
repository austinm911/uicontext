import { Command, Component, Mount, Router, Subscription, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema, Stream } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent_ from "../../../../agent/Agent.ts"
import { accepted, Outcome, pending, pendingOf, refused } from "../../../../domain/Outcome.ts"
import { Composer } from "../../../../kit/Composer.ts"
import { ComputerPreview, ComputerView } from "../../../../kit/Computer.ts"
import { ConversationViewport } from "../../../../kit/ConversationViewport.ts"
import { PersonaAvatar } from "../../../../kit/Persona.ts"
import { RoutineEditor } from "../../../../kit/RoutineEditor.ts"
import { Empty, Skeleton } from "../../../../kit/States.ts"
import { Sheet } from "../../../../Sheet.ts"
import { sx } from "../../../../Sx.ts"
import { color, font, motion, radius, space } from "../../../../tokens.stylex.ts"
import { TemplateIcon } from "../../../shared/Frame.ts"
import { TrackWidth } from "../../../shared/width.ts"
import { Conversation } from "../../components/Conversation.ts"
import { MemoryPanel } from "../../components/MemoryPanel.ts"
import { SkillsPanel } from "../../components/SkillsPanel.ts"
import { Agent, possessive, type Routine, routineLine, timeZone } from "../../domain/Agent.ts"
import { screenImage } from "../../domain/screen.ts"
import { WatchRoutines } from "../../queries/WatchRoutines.ts"
import { WatchSession } from "../../queries/WatchSession.ts"
import { agentHref, BotConsoleRoute, homeHref, memoryHref, Panel, routineHref, skillsHref } from "../../routes.ts"
import { Agents, AgentsLive } from "../../services/Agents.ts"

// `/agents/:agent` and its panel routes: the conversation with one agent, and beside it the agent's
// side: its screen (live, with Take over), its routines, and links to what it remembers and knows.
// A routine, memory or skills open in the panel and have their own URL. Taking over the screen, or
// pressing it, fills the conversation's place with the full screen until you hand it back or close
// it. On a narrow frame the panel is a sheet.

export const AgentPageMessage = UiSchema.TaggedEnum({
	SentComposer: { text: Schema.String, mentions: Schema.Array(Schema.String), request: Schema.optional(Schema.String) },
	/** an agent's shortcut to the composer */
	RequestedSend: { text: Schema.String },
	RequestedStopComposer: {},
	SucceededSendMessage: { request: Schema.String },
	FailedSendMessage: { request: Schema.String, reason: Schema.String },
	SawUnread: {},
	ChangedWidth: { wide: Schema.Boolean },
	ClickedTogglePanel: {},
	ClickedClosePanelRoute: {},
	ClickedSide: {},
	RequestedCloseSheet: {},
	ClickedOpenScreen: {},
	ClickedCloseScreen: {},
	ClickedTakeOver: {},
	ClickedHandBack: {},
	CompletedChangeControl: { request: Schema.String },
	ChoseCard: { entry: Schema.String, choice: Schema.String },
	SucceededAnswer: { entry: Schema.String },
	FailedAnswer: { entry: Schema.String, reason: Schema.String },
	ClickedNewRoutine: {},
	SucceededCreateRoutine: { routine: Schema.String },
	RequestedSaveRoutine: { routine: Schema.String, name: Schema.String, instruction: Schema.String, schedules: Schema.Array(Schema.String) },
	RequestedActiveRoutine: { routine: Schema.String, active: Schema.Boolean },
	RequestedTestRunRoutine: { routine: Schema.String },
	RequestedDeleteRoutine: { routine: Schema.String },
	SucceededChangeRoutine: { request: Schema.String },
	FailedChangeRoutine: { request: Schema.String, reason: Schema.String },
})
type AgentPageMessage = typeof AgentPageMessage.Type

export class SendMessage extends Command.Service<SendMessage>()("bot-console/SendMessage", {
	args: { agent: Schema.String, text: Schema.String, mentions: Schema.Array(Schema.String), request: Schema.String },
	success: AgentPageMessage,
}) {
	static readonly layer = this.toLayer(Agents.useSync((agents) => ({ agent, text, mentions, request }) =>
		agents.send(agent, text, mentions).pipe(Effect.match({
			onSuccess: () => AgentPageMessage.SucceededSendMessage({ request }),
			onFailure: (error) => AgentPageMessage.FailedSendMessage({ request, reason: error._tag === "AgentRefused" ? error.reason : "This agent no longer exists." }),
		}))))
}

export class StopAgent extends Command.Service<StopAgent>()("bot-console/StopAgent", { args: { agent: Schema.String } }) {
	static readonly layer = this.toLayer(Agents.useSync((agents) => ({ agent }) => agents.stop(agent)))
}

export class MarkRead extends Command.Service<MarkRead>()("bot-console/MarkRead", { args: { agent: Schema.String } }) {
	static readonly layer = this.toLayer(Agents.useSync((agents) => ({ agent }) => agents.markRead(agent)))
}

export class ChangeControl extends Command.Service<ChangeControl>()("bot-console/ChangeControl", {
	args: { agent: Schema.String, who: Schema.Literals(["person", "agent"]), request: Schema.String },
	success: AgentPageMessage,
}) {
	static readonly layer = this.toLayer(Agents.useSync((agents) => ({ agent, who, request }) =>
		agents.control(agent, who).pipe(Effect.match({
			onSuccess: () => AgentPageMessage.CompletedChangeControl({ request }),
			onFailure: () => AgentPageMessage.CompletedChangeControl({ request }),
		}))))
}

export class AnswerCard extends Command.Service<AnswerCard>()("bot-console/AnswerCard", {
	args: { agent: Schema.String, entry: Schema.String, choice: Schema.String },
	success: AgentPageMessage,
}) {
	static readonly layer = this.toLayer(Agents.useSync((agents) => ({ agent, entry, choice }) =>
		agents.answer(agent, entry, choice).pipe(Effect.match({
			onSuccess: () => AgentPageMessage.SucceededAnswer({ entry }),
			onFailure: ({ reason }) => AgentPageMessage.FailedAnswer({ entry, reason }),
		}))))
}

export class CreateRoutine extends Command.Service<CreateRoutine>()("bot-console/CreateRoutine", {
	args: { agent: Schema.String },
	success: AgentPageMessage,
}) {
	static readonly layer = this.toLayer(Agents.useSync((agents) => ({ agent }) =>
		Effect.map(agents.createRoutine(agent), (routine) => AgentPageMessage.SucceededCreateRoutine({ routine }))))
}

const RoutineChange = Schema.Union([
	Schema.TaggedStruct("Save", { name: Schema.String, instruction: Schema.String, schedules: Schema.Array(Schema.String) }),
	Schema.TaggedStruct("Active", { active: Schema.Boolean }),
	Schema.TaggedStruct("Test", {}),
	Schema.TaggedStruct("Delete", {}),
])

export class ChangeRoutine extends Command.Service<ChangeRoutine>()("bot-console/ChangeRoutine", {
	args: { agent: Schema.String, routine: Schema.String, change: RoutineChange, request: Schema.String },
	success: AgentPageMessage,
}) {
	static readonly layer = this.toLayer(Agents.useSync((agents) => ({ agent, routine, change, request }) => {
		const work = change._tag === "Save" ? agents.saveRoutine(agent, routine, change)
			: change._tag === "Active" ? agents.setRoutineActive(agent, routine, change.active)
			: change._tag === "Test" ? agents.testRoutine(agent, routine)
			: agents.deleteRoutine(agent, routine)
		return work.pipe(Effect.match({
			onSuccess: () => AgentPageMessage.SucceededChangeRoutine({ request }),
			onFailure: ({ reason }) => AgentPageMessage.FailedChangeRoutine({ request, reason }),
		}))
	}))
}

const phone = "@container agent (max-width: 639px)"

const styles = stylex.create({
	root: { containerName: "agent", containerType: "inline-size", display: "flex", flexDirection: "column", flexGrow: 1, minWidth: 0, minHeight: 0, height: "100%" },
	split: { display: "flex", flexGrow: 1, minHeight: 0 },
	main: { display: "flex", flexDirection: "column", flexGrow: 1, minWidth: 0, minHeight: 0, backgroundColor: color.panel },
	head: { display: "flex", alignItems: "center", gap: space.sm, flexShrink: 0, minHeight: 52, paddingInline: { default: space.lg, [phone]: space.sm },
		borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	back: { display: { default: "none", [phone]: "grid" } },
	who: { display: "flex", alignItems: "center", gap: space.sm, flexGrow: 1, minWidth: 0, fontSize: font.base, fontWeight: 600 },
	name: { margin: 0, fontSize: font.base, fontWeight: 600, letterSpacing: "-0.01em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	iconButton: {
		position: "relative", display: "grid", placeItems: "center", flexShrink: 0,
		width: { default: 32, "@media (pointer: coarse)": 40 }, height: { default: 32, "@media (pointer: coarse)": 40 },
		padding: 0, borderWidth: 0, borderRadius: radius.md, backgroundColor: { default: "transparent", ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		color: { default: color.muted, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.fg } }, cursor: "pointer", textDecoration: "none",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		transitionProperty: "background-color, color, transform", transitionDuration: motion.fast, transitionTimingFunction: motion.ease,
		transform: { default: "none", ":active": "scale(0.94)" },
	},
	lit: { color: { default: color.info, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.info } } },
	pressed: { backgroundColor: { default: color.selected, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.selected } }, color: color.fg },
	liveDot: { position: "absolute", top: 6, insetInlineEnd: 6, width: 6, height: 6, borderRadius: radius.full, backgroundColor: color.info },
	thread: { display: "grid", flexGrow: 1, minHeight: 0 },
	composer: { flexShrink: 0, width: "100%", maxWidth: 720, marginInline: "auto", boxSizing: "border-box",
		paddingInline: { default: space.xl, [phone]: space.md }, paddingBottom: space.lg, paddingTop: space.xs },
	hello: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: space.md, height: "100%", padding: space.xl, textAlign: "center" },
	helloTitle: { margin: 0, fontSize: font.lg, fontWeight: 600, color: color.fg },
	helloHint: { margin: 0, maxWidth: "36ch", color: color.muted, fontSize: font.sm, lineHeight: 1.5 },
	screen: { display: "flex", flexDirection: "column", gap: space.md, flexGrow: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", padding: { default: space.xl, [phone]: space.md } },
	screenBar: { display: "flex", alignItems: "center", gap: space.md, flexWrap: "wrap" },
	textButton: { display: "inline-flex", alignItems: "center", gap: space.xs, height: 32, paddingInline: space.sm, marginInlineStart: `calc(-1 * ${space.sm})`, borderWidth: 0, borderRadius: radius.md,
		backgroundColor: { default: "transparent", ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } }, color: { default: color.muted, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.fg } }, fontFamily: "inherit", fontSize: font.sm, cursor: "pointer",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` } },
	panel: { display: "flex", flexDirection: "column", flexShrink: 0, width: 360, minHeight: 0,
		borderInlineStartWidth: 1, borderInlineStartStyle: "solid", borderInlineStartColor: color.line, backgroundColor: color.panel },
	panelHead: { display: "flex", alignItems: "center", gap: space.xs, flexShrink: 0, minHeight: 52, paddingInline: space.sm,
		borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	panelTitle: { flexGrow: 1, margin: 0, paddingInline: space.sm, fontSize: font.sm, fontWeight: 600, textAlign: "center" },
	panelBody: { display: "flex", flexDirection: "column", gap: space.xl, flexGrow: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", padding: space.lg },
	section: { display: "flex", flexDirection: "column", gap: space.xs },
	sectionHead: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.sm, minHeight: 28 },
	sectionTitle: { margin: 0, color: color.muted, fontSize: font.sm, fontWeight: 500 },
	rows: { display: "flex", flexDirection: "column", gap: 1, margin: 0, padding: 0, listStyle: "none" },
	row: { display: "flex", alignItems: "flex-start", gap: space.md, paddingBlock: space.sm, paddingInline: space.sm, borderRadius: radius.md,
		color: color.fg, textDecoration: "none", backgroundColor: { default: "transparent", ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` }, outlineOffset: -2 },
	rowIcon: { display: "grid", placeItems: "center", flexShrink: 0, width: 18, height: 20, color: color.success },
	rowIconOff: { color: color.faint },
	rowText: { display: "flex", flexDirection: "column", gap: 1, minWidth: 0 },
	rowName: { fontSize: font.sm, fontWeight: 500, overflowWrap: "anywhere" },
	rowMeta: { color: color.faint, fontSize: font.xs },
	none: { margin: 0, paddingInline: space.sm, color: color.faint, fontSize: font.sm, lineHeight: 1.5 },
	sheet: { maxHeight: "88dvh" },
	sheetBody: { display: "flex", flexDirection: "column", gap: space.xl },
	spacer: { width: 32, flexShrink: 0 },
	loading: { padding: space.xl },
})

const AgentPageProps = Schema.Struct({ agent: Agent, agents: Schema.Array(Agent), now: Schema.String, panel: Panel })
type AgentPageProps = typeof AgentPageProps.Type

const AgentPageModel = Schema.Struct({
	/** wide enough for the panel beside the conversation; narrower, it's a sheet */
	wide: Schema.Boolean,
	/** the panel beside the conversation, on a wide frame */
	panelOpen: Schema.Boolean,
	/** the panel as a sheet, on a narrow frame */
	sheetOpen: Schema.Boolean,
	/** the full screen in the conversation's place */
	screenOpen: Schema.Boolean,
	send: Schema.NullOr(Outcome),
	control: Schema.NullOr(Outcome),
	answers: Schema.Record(Schema.String, Outcome),
	routine: Schema.NullOr(Outcome),
	seq: Schema.Number,
})
type AgentPageModel = typeof AgentPageModel.Type

const PageAgent = Agent_.contract({
	component: "AgentPage",
	message: AgentPageMessage,
	id: (props: AgentPageProps) => `bot-console-agent:${props.agent.id}`,
	label: (_model: AgentPageModel, props: AgentPageProps) => `Conversation with ${props.agent.name}`,
	snapshot: {
		schema: Schema.Struct({ agent: Schema.String, status: Schema.String, panel: Schema.String, screenOpen: Schema.Boolean }),
		from: (model, props) => ({ agent: props.agent.name, status: props.agent.status, panel: props.panel._tag, screenOpen: model.screenOpen }),
	},
	actions: {
		RequestedSend: { description: "Send the agent a message, as the person would from the composer. Name another agent with @Name to ask it." },
		ClickedTakeOver: { description: "Take over the agent's screen", consequential: true },
		ClickedHandBack: { description: "Hand the screen back to the agent" },
		ClickedNewRoutine: { description: "Start a new routine for this agent and open it in the panel" },
	},
})

const push = (route: BotConsoleRoute) => Router.push(BotConsoleRoute, route).pipe(Command.asNoop)
type Step = { readonly model: AgentPageModel; readonly props: AgentPageProps }

const send = ($: Step, text: string, mentions: ReadonlyArray<string>, request?: string) => {
	const id = request ?? `send-${$.model.seq + 1}`
	return { id, run: SendMessage.make({ agent: $.props.agent.id, text, mentions: [...mentions], request: id }) }
}
/** the ids of the agents named "@Name" in the text */
const mentionedIn = (text: string, agents: ReadonlyArray<Agent>) => agents.filter((a) => text.includes(`@${a.name}`)).map((a) => a.id)
const routineOf = (panel: Panel) => (panel._tag === "Routine" ? panel.routine : undefined)

export const AgentPageNoDeps = Html.component({
	name: "AgentPage",
	props: AgentPageProps,
	model: AgentPageModel,
	message: AgentPageMessage,
	queries: {
		session: { query: WatchSession, args: ({ props }) => ({ agent: props.agent.id }) },
		routines: { query: WatchRoutines, args: ({ props }) => ({ agent: props.agent.id }) },
	},
	restore: (model) => ({ ...model, send: null, control: null, answers: {}, routine: null, sheetOpen: false }),
}).make({
	init: () => ({ wide: true, panelOpen: true, sheetOpen: false, screenOpen: false, send: null, control: null, answers: {}, routine: null, seq: 0 }),
	subscriptions: ($) => [
		PageAgent($),
		// reading the conversation reads its news: when the agent reports while it's open, it's read
		$.props.agent.unread && Subscription.make("bot-console-seen", $.props.agent.id, () => Stream.make(AgentPageMessage.SawUnread())),
	],
	update: {
		SentComposer: ($, { text, mentions, request }) => {
			const { id, run } = send($, text, mentions, request)
			return $.evolve({ send: pending(id), seq: (n) => n + 1, screenOpen: false }).run(run)
		},
		RequestedSend: ($, { text }) => {
			const { id, run } = send($, text, mentionedIn(text, $.props.agents))
			return $.evolve({ send: pending(id), seq: (n) => n + 1 }).run(run)
		},
		SucceededSendMessage: ($, { request }) => $.evolve({ send: accepted(request) }),
		FailedSendMessage: ($, { request, reason }) => $.evolve({ send: refused(request, reason) }),
		RequestedStopComposer: ($) => $.run(StopAgent.make({ agent: $.props.agent.id })),
		SawUnread: ($) => $.run(MarkRead.make({ agent: $.props.agent.id })),
		ChangedWidth: ($, { wide }) => $.evolve({ wide, sheetOpen: false }),
		ClickedSide: ($) => ($.model.wide ? $.evolve({ panelOpen: (open) => !open }) : $.evolve({ sheetOpen: true })),
		ClickedTogglePanel: ($) => $.evolve({ panelOpen: (open) => !open }),
		ClickedClosePanelRoute: ($) => $.evolve({ panelOpen: false }).run(push(BotConsoleRoute.Agent({ params: { agent: $.props.agent.id } }))),
		RequestedCloseSheet: ($) => {
			const step = $.evolve({ sheetOpen: false })
			// a panel route on a phone is the sheet: closing it goes back to the conversation
			return $.props.panel._tag === "Overview" ? step : step.run(push(BotConsoleRoute.Agent({ params: { agent: $.props.agent.id } })))
		},
		ClickedOpenScreen: ($) => $.evolve({ screenOpen: true, sheetOpen: false }),
		ClickedCloseScreen: ($) => $.evolve({ screenOpen: false }),
		ClickedTakeOver: ($) => pendingOf($.model.control) !== null ? $.model
			: $.evolve({ screenOpen: true, sheetOpen: false, control: pending("take") })
				.run(ChangeControl.make({ agent: $.props.agent.id, who: "person", request: "take" })),
		ClickedHandBack: ($) => pendingOf($.model.control) !== null ? $.model
			: $.evolve({ screenOpen: false, control: pending("return") })
				.run(ChangeControl.make({ agent: $.props.agent.id, who: "agent", request: "return" })),
		CompletedChangeControl: ($, { request }) => $.evolve({ control: accepted(request) }),
		ChoseCard: ($, { entry, choice }) => $.evolve({ answers: (all) => ({ ...all, [entry]: pending(choice) }) })
			.run(AnswerCard.make({ agent: $.props.agent.id, entry, choice })),
		SucceededAnswer: ($, { entry }) => $.evolve({ answers: (all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== entry)) }),
		FailedAnswer: ($, { entry, reason }) => $.evolve({ answers: (all) => ({ ...all, [entry]: refused(entry, reason) }) }),
		ClickedNewRoutine: ($) => $.run(CreateRoutine.make({ agent: $.props.agent.id })),
		SucceededCreateRoutine: ($, { routine }) => $.evolve({ panelOpen: true }).run(push(BotConsoleRoute.Routine({ params: { agent: $.props.agent.id, routine } }))),
		RequestedSaveRoutine: ($, { routine, name, instruction, schedules }) => $.evolve({ routine: pending("save") })
			.run(ChangeRoutine.make({ agent: $.props.agent.id, routine, change: { _tag: "Save", name, instruction, schedules }, request: "save" })),
		RequestedActiveRoutine: ($, { routine, active }) => $.evolve({ routine: pending("active") })
			.run(ChangeRoutine.make({ agent: $.props.agent.id, routine, change: { _tag: "Active", active }, request: "active" })),
		RequestedTestRunRoutine: ($, { routine }) => $.evolve({ routine: pending("test") })
			.run(ChangeRoutine.make({ agent: $.props.agent.id, routine, change: { _tag: "Test" }, request: "test" })),
		RequestedDeleteRoutine: ($, { routine }) => $.evolve({ routine: pending("delete") })
			.run(ChangeRoutine.make({ agent: $.props.agent.id, routine, change: { _tag: "Delete" }, request: "delete" })),
		SucceededChangeRoutine: ($, { request }) => {
			const step = $.evolve({ routine: accepted(request) })
			return request === "delete" ? step.run(push(BotConsoleRoute.Agent({ params: { agent: $.props.agent.id } }))) : step
		},
		FailedChangeRoutine: ($, { request, reason }) => $.evolve({ routine: refused(request, reason) }),
	},
	view: (h, model) => {
		const { agent, agents, now, panel } = h.props
		const sessionResult = h.queries.session
		const session = AsyncResult.isSuccess(sessionResult) ? sessionResult.value : undefined
		const routines: ReadonlyArray<Routine> = AsyncResult.getOrElse(h.queries.routines, () => [])
		const screen = session?.screen
		const running = session?.running === true
		const live = screen !== undefined && (screen.state === "live" || screen.control !== "agent")
		const others = agents.filter((a) => a.id !== agent.id)
		const showPanel = model.wide && (model.panelOpen || panel._tag !== "Overview")
		const sheetOpen = !model.wide && (model.sheetOpen || panel._tag !== "Overview")
		const icon = (name: Parameters<typeof TemplateIcon>[1]) => TemplateIcon(h, name, 18)

		const thread = AsyncResult.isFailure(sessionResult)
			? Empty(h, { heading: "h2", title: "This agent isn't available", hint: "It may have been removed." })
			: session === undefined
				? h.div.attrs(sx(styles.loading)).children(Skeleton(h, { label: "Loading the conversation", shape: "rows", count: 4 }))
				: session.entries.length === 0
					? h.div.attrs(sx(styles.hello)).children(
						PersonaAvatar(h, { persona: agent.persona, size: "xl", state: "idle" }),
						h.h2.attrs(sx(styles.helloTitle)).children(agent.name),
						h.p.attrs(sx(styles.helloHint)).children(`Give ${agent.name} a job in your first message. It works on its own computer and checks in here.`),
					)
					: ConversationViewport(h, {
						key: agent.id,
						props: { label: `Conversation with ${agent.name}`, latest: [...session.entries].reverse().find((e) => e._tag === "Person")?.id ?? "" },
						slots: {
							content: Conversation(h, {
								agent, entries: session.entries, now, names: agents.map((a) => a.name),
								answer: (entry, choice) => AgentPageMessage.ChoseCard({ entry, choice }),
								outcomes: model.answers,
							}),
						},
					})

		const takeover = screen !== undefined && (model.screenOpen || screen.control === "person") && h.div.attrs(sx(styles.screen)).children(
			// while you drive, the screen stays until you hand it back; watching, you can go back
			screen.control !== "person" && h.div.attrs(sx(styles.screenBar)).children(
				h.button.attrs({ type: "button", ...sx(styles.textButton) }).on("click", AgentPageMessage.ClickedCloseScreen()).children(icon("back"), "Conversation"),
			),
			ComputerView(h, {
				key: `screen-${agent.id}`,
				props: {
					id: agent.id, label: `${possessive(agent.name)} screen`, agentId: `bot-console-computer:${agent.id}`,
					source: { _tag: "Image", src: screenImage(screen) }, state: screen.state, control: screen.control,
					...(screen.url === undefined ? {} : { url: screen.url }),
					...(screen.note === undefined || screen.control !== "offered" ? {} : { controlNote: screen.note }),
					can: ["take", "return"], timeZone, locale: "en-US", aspect: "16/10", outcome: model.control,
				},
				onEmit: {
					RequestedTakeControl: () => AgentPageMessage.ClickedTakeOver(),
					RequestedReturnControl: () => AgentPageMessage.ClickedHandBack(),
					RequestedStartRecording: () => undefined,
					RequestedStopRecording: () => undefined,
					RequestedReconnect: () => undefined,
					RequestedAction: () => undefined,
				},
			}),
		)

		const overview = (where: string) => [
			screen !== undefined && ComputerPreview(h, {
				src: screenImage(screen), label: `${possessive(agent.name)} screen`, live: running || screen.state === "live", control: screen.control,
				...(screen.note === undefined ? {} : { note: screen.note }),
				onOpen: AgentPageMessage.ClickedOpenScreen(), onTakeOver: AgentPageMessage.ClickedTakeOver(), onHandBack: AgentPageMessage.ClickedHandBack(),
				busy: pendingOf(model.control) !== null,
			}),
			h.section.key(`routines-${where}`).attrs({ "aria-labelledby": `routines-${where}`, ...sx(styles.section) }).children(
				h.div.attrs(sx(styles.sectionHead)).children(
					h.h2.attrs({ id: `routines-${where}`, ...sx(styles.sectionTitle) }).children("Routines"),
					h.button.attrs({ type: "button", "aria-label": "New routine", title: "New routine", ...sx(styles.iconButton) })
						.on("click", AgentPageMessage.ClickedNewRoutine()).children(TemplateIcon(h, "plus", 16)),
				),
				routines.length === 0
					? h.p.attrs(sx(styles.none)).children(`None yet. Ask ${agent.name} to do something every morning, and it sets one up.`)
					: h.ul.attrs(sx(styles.rows)).children(routines.map((r) =>
						h.li.key(r.id).children(h.a.attrs({ href: routineHref(agent.id, r.id), ...sx(styles.row) }).children(
							h.span.attrs(sx(styles.rowIcon, !r.active && styles.rowIconOff)).children(TemplateIcon(h, r.active ? "clock" : "pause", 15)),
							h.span.attrs(sx(styles.rowText)).children(
								h.span.attrs(sx(styles.rowName)).children(r.name),
								h.span.attrs(sx(styles.rowMeta)).children(routineLine(r)),
							),
						))
					)),
			),
			h.section.key(`knows-${where}`).attrs({ "aria-label": "What it knows", ...sx(styles.section) }).children(
				h.ul.attrs(sx(styles.rows)).children(
					h.li.key("memory").children(h.a.attrs({ href: memoryHref(agent.id), ...sx(styles.row) }).children(
						h.span.attrs(sx(styles.rowIcon, styles.rowIconOff)).children(TemplateIcon(h, "brain", 15)),
						h.span.attrs(sx(styles.rowText)).children(h.span.attrs(sx(styles.rowName)).children("Memory"), h.span.attrs(sx(styles.rowMeta)).children("What it remembers about you")),
					)),
					h.li.key("skills").children(h.a.attrs({ href: skillsHref(agent.id), ...sx(styles.row) }).children(
						h.span.attrs(sx(styles.rowIcon, styles.rowIconOff)).children(TemplateIcon(h, "spark", 15)),
						h.span.attrs(sx(styles.rowText)).children(h.span.attrs(sx(styles.rowName)).children("Skills"), h.span.attrs(sx(styles.rowMeta)).children("What it knows how to do")),
					)),
				),
			),
		]

		const routineId = routineOf(panel)
		const routine = routines.find((r) => r.id === routineId)
		const panelView = (where: string) => {
			switch (panel._tag) {
				case "Overview": return overview(where)
				case "Memory": return MemoryPanel(h, { key: `${where}-${agent.id}`, props: { agent } })
				case "Skills": return SkillsPanel(h, { key: `${where}-${agent.id}`, props: { agent } })
				case "Routine": return routine === undefined
					? AsyncResult.isSuccess(h.queries.routines) ? h.p.attrs(sx(styles.none)).children("This routine was deleted.") : Skeleton(h, { label: "Loading the routine", shape: "rows", count: 3 })
					: RoutineEditor(h, {
						key: `${where}-${routine.id}`,
						props: {
							id: routine.id, name: routine.name, instruction: routine.instruction, schedules: routine.schedules, active: routine.active, runs: routine.runs,
							now, timeZone, locale: "en-US", can: ["edit", "toggle", "test", "delete"], outcome: model.routine, agentId: `bot-console-routine:${routine.id}`,
						},
						onEmit: {
							RequestedSave: ({ name, instruction, schedules }) => AgentPageMessage.RequestedSaveRoutine({ routine: routine.id, name, instruction, schedules }),
							RequestedActive: ({ active }) => AgentPageMessage.RequestedActiveRoutine({ routine: routine.id, active }),
							RequestedTestRun: () => AgentPageMessage.RequestedTestRunRoutine({ routine: routine.id }),
							RequestedDelete: () => AgentPageMessage.RequestedDeleteRoutine({ routine: routine.id }),
						},
					})
			}
		}
		const panelTitle = panel._tag === "Overview" ? "" : panel._tag === "Routine" ? "Routine" : panel._tag

		return h.div.attrs(sx(styles.root)).onMount(TrackWidth({ at: 880 }).pipe(Mount.map((wide) => AgentPageMessage.ChangedWidth({ wide })))).children(
			h.div.attrs(sx(styles.split)).children(
				h.section.attrs({ "aria-label": agent.name, ...sx(styles.main) }).children(
					h.header.attrs(sx(styles.head)).children(
						h.a.attrs({ href: homeHref, "aria-label": "All agents", title: "All agents", ...sx(styles.iconButton, styles.back) }).children(icon("back")),
						h.div.attrs(sx(styles.who)).children(
							PersonaAvatar(h, { persona: agent.persona, size: "sm", state: running ? "working" : agent.state === "waiting" ? "waiting" : "idle" }),
							h.h1.attrs(sx(styles.name)).children(agent.name),
						),
						h.button.attrs({
							type: "button", "aria-label": model.wide ? (showPanel ? "Hide panel" : "Show panel") : "Screen and routines",
							title: model.wide ? (showPanel ? "Hide panel" : "Show panel") : "Screen and routines",
							"aria-pressed": model.wide ? String(showPanel) : undefined,
							...sx(styles.iconButton, model.wide && showPanel && styles.pressed, live && styles.lit),
						}).on("click", AgentPageMessage.ClickedSide()).children(icon("monitor"), live && h.span.attrs({ "aria-hidden": "true", ...sx(styles.liveDot) })),
					),
					takeover !== false ? takeover : h.div.attrs(sx(styles.thread)).children(thread),
					h.div.attrs(sx(styles.composer)).children(Composer(h, {
						key: agent.id,
						props: {
							label: `Message ${agent.name}`, placeholder: `Message ${agent.name}`, running, outcome: model.send,
							agentId: `bot-console-composer:${agent.id}`, attachments: true,
							mentionables: others.map((a) => ({ id: a.id, name: a.name, kind: "agent" as const })),
						},
						onEmit: {
							Sent: ({ text, request, mentions }) => AgentPageMessage.SentComposer({
								text, mentions: (mentions ?? []).map((m) => m.id), ...(request === undefined ? {} : { request }),
							}),
							Attached: () => undefined,
							RequestedStop: () => AgentPageMessage.RequestedStopComposer(), RequestedSchedule: () => undefined, PickedShortcut: () => undefined, RequestedEditLast: () => undefined, Drafted: () => undefined,
						},
					})),
				),
				showPanel && h.aside.attrs({ "aria-label": `${possessive(agent.name)} side`, ...sx(styles.panel) }).children(
					h.div.attrs(sx(styles.panelHead)).children(
						panel._tag !== "Overview"
							? h.a.attrs({ href: agentHref(agent.id), "aria-label": "Back", title: "Back", ...sx(styles.iconButton) }).children(icon("back"))
							: h.span.attrs({ "aria-hidden": "true", ...sx(styles.spacer) }),
						h.h2.attrs(sx(styles.panelTitle)).children(panelTitle),
						h.button.attrs({ type: "button", "aria-label": "Hide panel", title: "Hide panel", ...sx(styles.iconButton) })
							.on("click", panel._tag === "Overview" ? AgentPageMessage.ClickedTogglePanel() : AgentPageMessage.ClickedClosePanelRoute()).children(TemplateIcon(h, "close", 16)),
					),
					h.div.attrs(sx(styles.panelBody)).children(panelView("panel")),
				),
			),
			Sheet(h, {
				key: "side",
				open: sheetOpen,
				side: "bottom",
				title: panel._tag === "Overview" ? agent.name : panelTitle,
				onRequestedClose: AgentPageMessage.RequestedCloseSheet(),
				style: styles.sheet,
				children: sheetOpen ? [h.div.attrs(sx(styles.sheetBody)).children(panelView("sheet"))] : [],
			}),
		)
	},
})

export const AgentPage = AgentPageNoDeps.pipe(Component.provide(
	Layer.mergeAll(WatchSession.layer, WatchRoutines.layer, SendMessage.layer, StopAgent.layer, MarkRead.layer, ChangeControl.layer, AnswerCard.layer, CreateRoutine.layer, ChangeRoutine.layer)
		.pipe(Layer.provide(AgentsLive)),
))
