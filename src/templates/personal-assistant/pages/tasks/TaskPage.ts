import { Command, Component, Mount, Subscription, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema, Stream } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../../../agent/Agent.ts"
import { accepted, Outcome, pending, refused } from "../../../../domain/Outcome.ts"
import { BrowserPanel } from "../../../../kit/Browser.ts"
import { Composer } from "../../../../kit/Composer.ts"
import { ConversationViewport } from "../../../../kit/ConversationViewport.ts"
import { FileList } from "../../../../kit/FileList.ts"
import { PersonaAvatar } from "../../../../kit/Persona.ts"
import { Empty, Skeleton } from "../../../../kit/States.ts"
import { Sheet } from "../../../../Sheet.ts"
import { sx } from "../../../../Sx.ts"
import { color, font, motion, radius, space } from "../../../../tokens.stylex.ts"
import { TemplateIcon } from "../../../shared/Frame.ts"
import { TrackWidth } from "../../../shared/width.ts"
import { SamplePage } from "../../components/SamplePage.ts"
import { TaskThread } from "../../components/TaskThread.ts"
import { Assistant, Task, type Thread } from "../../domain/Assistant.ts"
import { WatchThread } from "../../queries/WatchThread.ts"
import { assistantHref } from "../../routes.ts"
import { Assistants, AssistantsLive } from "../../services/Assistants.ts"
import { possessive } from "../../../shared/words.ts"

// `/tasks/:task`: one task. The thread on the start side; on the end side what the assistant is
// working in: its browser (the real page it's reading, with its tabs and address) and the files the
// work produced. On a narrow frame the browser and files open as a sheet.

export const TaskPageMessage = UiSchema.TaggedEnum({
	SentComposer: { text: Schema.String, request: Schema.optional(Schema.String) },
	/** an agent's shortcut to the composer */
	RequestedSend: { text: Schema.String },
	SucceededSendFollowUp: { request: Schema.String },
	FailedSendFollowUp: { request: Schema.String, reason: Schema.String },
	ChoseAsk: { entry: Schema.String, choice: Schema.String },
	SucceededAnswerAsk: { entry: Schema.String },
	FailedAnswerAsk: { entry: Schema.String, reason: Schema.String },
	ClickedFlag: {},
	ClickedPanel: {},
	ClickedTab: { tab: Schema.Literals(["browser", "files"]) },
	RequestedCloseSheet: {},
	PickedBrowserTab: { tab: Schema.String },
	ClosedBrowserTab: { tab: Schema.String },
	SawUnread: {},
	ChangedWidth: { wide: Schema.Boolean },
})
type TaskPageMessage = typeof TaskPageMessage.Type

export class SendFollowUp extends Command.Service<SendFollowUp>()("personal-assistant/SendFollowUp", {
	args: { task: Schema.String, text: Schema.String, request: Schema.String },
	success: TaskPageMessage,
}) {
	static readonly layer = this.toLayer(Assistants.useSync((assistants) => ({ task, text, request }) =>
		assistants.send(task, text).pipe(Effect.match({
			onSuccess: () => TaskPageMessage.SucceededSendFollowUp({ request }),
			onFailure: ({ reason }) => TaskPageMessage.FailedSendFollowUp({ request, reason }),
		}))))
}

export class AnswerAsk extends Command.Service<AnswerAsk>()("personal-assistant/AnswerAsk", {
	args: { task: Schema.String, entry: Schema.String, choice: Schema.String },
	success: TaskPageMessage,
}) {
	static readonly layer = this.toLayer(Assistants.useSync((assistants) => ({ task, entry, choice }) =>
		assistants.answer(task, entry, choice).pipe(Effect.match({
			onSuccess: () => TaskPageMessage.SucceededAnswerAsk({ entry }),
			onFailure: ({ reason }) => TaskPageMessage.FailedAnswerAsk({ entry, reason }),
		}))))
}

export class FlagTask extends Command.Service<FlagTask>()("personal-assistant/FlagTask", { args: { task: Schema.String, on: Schema.Boolean } }) {
	static readonly layer = this.toLayer(Assistants.useSync((assistants) => ({ task, on }) => assistants.flag(task, on)))
}
export class MarkTaskRead extends Command.Service<MarkTaskRead>()("personal-assistant/MarkTaskRead", { args: { task: Schema.String } }) {
	static readonly layer = this.toLayer(Assistants.useSync((assistants) => ({ task }) => assistants.markRead(task)))
}
export class SelectTab extends Command.Service<SelectTab>()("personal-assistant/SelectTab", { args: { task: Schema.String, tab: Schema.String } }) {
	static readonly layer = this.toLayer(Assistants.useSync((assistants) => ({ task, tab }) => assistants.selectTab(task, tab)))
}
export class CloseTab extends Command.Service<CloseTab>()("personal-assistant/CloseTab", { args: { task: Schema.String, tab: Schema.String } }) {
	static readonly layer = this.toLayer(Assistants.useSync((assistants) => ({ task, tab }) => assistants.closeTab(task, tab)))
}

const phone = "@container task (max-width: 639px)"

const styles = stylex.create({
	root: { containerName: "task", containerType: "inline-size", display: "flex", flexGrow: 1, minWidth: 0, minHeight: 0, height: "100%" },
	main: { display: "flex", flexDirection: "column", flexGrow: 1, minWidth: 0, minHeight: 0, backgroundColor: color.panel },
	head: { display: "flex", alignItems: "center", gap: space.sm, flexShrink: 0, minHeight: 52, paddingInline: { default: space.lg, [phone]: space.sm },
		borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	back: { display: { default: "none", [phone]: "grid" } },
	title: { flexGrow: 1, minWidth: 0, margin: 0, fontSize: font.base, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	iconButton: {
		position: "relative", display: "grid", placeItems: "center", flexShrink: 0,
		width: { default: 32, "@media (pointer: coarse)": 40 }, height: { default: 32, "@media (pointer: coarse)": 40 },
		padding: 0, borderWidth: 0, borderRadius: radius.md, backgroundColor: { default: "transparent", ":hover": color.hover },
		color: { default: color.muted, ":hover": color.fg }, cursor: "pointer", textDecoration: "none",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		transitionProperty: "background-color, color, transform", transitionDuration: motion.fast, transitionTimingFunction: motion.ease,
		transform: { default: "none", ":active": "scale(0.94)" },
	},
	on: { backgroundColor: { default: color.selected, ":hover": color.selected }, color: color.fg },
	flagOn: { color: { default: color.danger, ":hover": color.danger } },
	thread: { display: "grid", flexGrow: 1, minHeight: 0 },
	composer: { flexShrink: 0, width: "100%", maxWidth: 680, marginInline: "auto", boxSizing: "border-box",
		paddingInline: { default: space.xl, [phone]: space.md }, paddingBottom: space.lg, paddingTop: space.xs },
	panel: { display: "flex", flexDirection: "column", flexShrink: 0, width: "clamp(380px, 46%, 640px)", minHeight: 0,
		borderInlineStartWidth: 1, borderInlineStartStyle: "solid", borderInlineStartColor: color.line, backgroundColor: color.raised },
	tabs: { display: "flex", alignItems: "center", gap: space.xs, flexShrink: 0, minHeight: 44, paddingInline: space.sm },
	tab: {
		display: "inline-flex", alignItems: "center", gap: space.sm, height: { default: 30, "@media (pointer: coarse)": 40 }, paddingInline: space.md,
		borderWidth: 0, borderRadius: radius.md, backgroundColor: { default: "transparent", ":hover": color.hover },
		color: { default: color.muted, ":hover": color.fg }, fontFamily: "inherit", fontSize: font.sm, fontWeight: 500, cursor: "pointer",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	tabOn: { backgroundColor: { default: color.panel, ":hover": color.panel }, color: color.fg, boxShadow: `0 0 0 1px ${color.line}` },
	count: { color: color.faint, fontSize: font.xs, fontVariantNumeric: "tabular-nums" },
	panelBody: { display: "flex", flexDirection: "column", flexGrow: 1, minHeight: 0, overflow: "hidden", backgroundColor: color.panel,
		borderTopWidth: 1, borderTopStyle: "solid", borderTopColor: color.line },
	files: { padding: space.sm, overflowY: "auto" },
	sheetBody: { display: "flex", flexDirection: "column", gap: space.md, height: "70dvh", minHeight: 0 },
	sheetPanel: { display: "flex", flexDirection: "column", flexGrow: 1, minHeight: 0, borderRadius: radius.lg, overflow: "hidden", borderWidth: 1, borderStyle: "solid", borderColor: color.line },
	loading: { padding: space.xl },
})

const TaskPageProps = Schema.Struct({ task: Task, assistant: Assistant, now: Schema.String })
type TaskPageProps = typeof TaskPageProps.Type
const TaskPageModel = Schema.Struct({
	wide: Schema.Boolean,
	panelOpen: Schema.Boolean,
	sheetOpen: Schema.Boolean,
	tab: Schema.Literals(["browser", "files"]),
	send: Schema.NullOr(Outcome),
	answers: Schema.Record(Schema.String, Outcome),
	seq: Schema.Number,
})
type TaskPageModel = typeof TaskPageModel.Type

const TaskAgent = Agent.contract({
	component: "TaskPage",
	message: TaskPageMessage,
	id: (props: TaskPageProps) => `personal-assistant-task:${props.task.id}`,
	label: (_model: TaskPageModel, props: TaskPageProps) => props.task.title,
	snapshot: {
		schema: Schema.Struct({ task: Schema.String, assistant: Schema.String, state: Schema.String, tab: Schema.String }),
		from: (model, props) => ({ task: props.task.title, assistant: props.assistant.name, state: props.task.state, tab: model.tab }),
	},
	actions: {
		RequestedSend: { description: "Add a message to this task, as the person would" },
		ClickedTab: { description: "Show the assistant's browser or the task's files" },
		ClickedFlag: { description: "Flag or unflag the task" },
	},
})

const send = ($: { readonly model: TaskPageModel; readonly props: TaskPageProps }, text: string, request?: string) => {
	const id = request ?? `send-${$.model.seq + 1}`
	return { id, run: SendFollowUp.make({ task: $.props.task.id, text, request: id }) }
}

export const TaskPageNoDeps = Html.component({
	name: "TaskPage",
	props: TaskPageProps,
	model: TaskPageModel,
	message: TaskPageMessage,
	queries: { thread: { query: WatchThread, args: ({ props }) => ({ task: props.task.id }) } },
	restore: (model) => ({ ...model, send: null, answers: {}, sheetOpen: false }),
}).make({
	init: () => ({ wide: true, panelOpen: true, sheetOpen: false, tab: "browser", send: null, answers: {}, seq: 0 }),
	subscriptions: ($) => [
		TaskAgent($),
		$.props.task.unread && Subscription.make("personal-assistant-seen", $.props.task.id, () => Stream.make(TaskPageMessage.SawUnread())),
	],
	update: {
		SentComposer: ($, { text, request }) => {
			const { id, run } = send($, text, request)
			return $.evolve({ send: pending(id), seq: (n) => n + 1 }).run(run)
		},
		RequestedSend: ($, { text }) => {
			const { id, run } = send($, text)
			return $.evolve({ send: pending(id), seq: (n) => n + 1 }).run(run)
		},
		SucceededSendFollowUp: ($, { request }) => $.evolve({ send: accepted(request) }),
		FailedSendFollowUp: ($, { request, reason }) => $.evolve({ send: refused(request, reason) }),
		ChoseAsk: ($, { entry, choice }) => $.evolve({ answers: (all) => ({ ...all, [entry]: pending(choice) }) }).run(AnswerAsk.make({ task: $.props.task.id, entry, choice })),
		SucceededAnswerAsk: ($, { entry }) => $.evolve({ answers: (all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== entry)) }),
		FailedAnswerAsk: ($, { entry, reason }) => $.evolve({ answers: (all) => ({ ...all, [entry]: refused(entry, reason) }) }),
		ClickedFlag: ($) => $.run(FlagTask.make({ task: $.props.task.id, on: !$.props.task.flagged })),
		ClickedPanel: ($) => ($.model.wide ? $.evolve({ panelOpen: (open) => !open }) : $.evolve({ sheetOpen: true })),
		ClickedTab: ($, { tab }) => $.evolve({ tab }),
		RequestedCloseSheet: ($) => $.evolve({ sheetOpen: false }),
		PickedBrowserTab: ($, { tab }) => $.run(SelectTab.make({ task: $.props.task.id, tab })),
		ClosedBrowserTab: ($, { tab }) => $.run(CloseTab.make({ task: $.props.task.id, tab })),
		SawUnread: ($) => $.run(MarkTaskRead.make({ task: $.props.task.id })),
		ChangedWidth: ($, { wide }) => $.evolve({ wide, sheetOpen: false }),
	},
	view: (h, model) => {
		const { task, assistant, now } = h.props
		const result = h.queries.thread
		const thread: Thread | undefined = AsyncResult.isSuccess(result) ? result.value : undefined
		const showPanel = model.wide && model.panelOpen
		const icon = (name: Parameters<typeof TemplateIcon>[1]) => TemplateIcon(h, name, 18)
		const where = (id: string) => [
			h.div.key(`tabs-${id}`).attrs({ role: "group", "aria-label": "Show", ...sx(styles.tabs) }).children(
				(["browser", "files"] as const).map((tab) => h.button.key(tab).attrs({
					type: "button", "aria-pressed": String(model.tab === tab), ...sx(styles.tab, model.tab === tab && styles.tabOn),
				}).on("click", TaskPageMessage.ClickedTab({ tab })).children(
					TemplateIcon(h, tab === "browser" ? "globe" : "files", 15),
					tab === "browser" ? "Browser" : "Files",
					tab === "files" && (thread?.files.length ?? 0) > 0 && h.span.attrs(sx(styles.count)).children(String(thread?.files.length)),
				)),
			),
			h.div.key(`body-${id}`).attrs(sx(styles.panelBody)).children(
				thread === undefined
					? Skeleton(h, { label: "Loading", shape: "block" })
					: model.tab === "browser"
						? BrowserPanel(h, {
							label: `${possessive(assistant.name)} browser`,
							tabs: thread.tabs.map(({ id: tabId, title, url, mark }) => ({ id: tabId, title, url, mark })),
							active: thread.active ?? undefined,
							onSelect: (tab) => TaskPageMessage.PickedBrowserTab({ tab }),
							onClose: (tab) => TaskPageMessage.ClosedBrowserTab({ tab }),
							canBack: false, canForward: false,
							empty: `${assistant.name} hasn't opened anything yet.`,
							children: (() => {
								const tab = thread.tabs.find((t) => t.id === thread.active) ?? thread.tabs[0]
								return tab === undefined ? [] : [SamplePage(h, tab.page)]
							})(),
						})
						: h.div.attrs(sx(styles.files)).children(FileList(h, {
							label: "Files", locale: "en-US",
							files: thread.files.map((f) => ({ ...f, href: `data:text/plain,${encodeURIComponent(f.name)}` })),
							empty: `Files ${assistant.name} downloads or makes show up here.`,
						})),
			),
		]
		const body = AsyncResult.isFailure(result)
			? Empty(h, { heading: "h2", title: "This task isn't available", hint: "It may have been deleted." })
			: thread === undefined
				? h.div.attrs(sx(styles.loading)).children(Skeleton(h, { label: "Loading the task", shape: "rows", count: 4 }))
				: ConversationViewport(h, {
					key: task.id,
					props: { label: task.title, latest: [...thread.entries].reverse().find((e) => e._tag === "Person")?.id ?? "" },
					slots: {
						content: TaskThread(h, {
							assistant, task, thread, now,
							answer: (entry, choice) => TaskPageMessage.ChoseAsk({ entry, choice }),
							outcomes: model.answers,
						}),
					},
				})
		return h.div.attrs(sx(styles.root)).onMount(TrackWidth({ at: 960 }).pipe(Mount.map((wide) => TaskPageMessage.ChangedWidth({ wide })))).children(
			h.section.attrs({ "aria-label": task.title, ...sx(styles.main) }).children(
				h.header.attrs(sx(styles.head)).children(
					h.a.attrs({ href: assistantHref(assistant.id), "aria-label": `${possessive(assistant.name)} tasks`, title: `${possessive(assistant.name)} tasks`, ...sx(styles.iconButton, styles.back) }).children(icon("back")),
					PersonaAvatar(h, { persona: assistant.persona, size: "sm", state: thread?.running === true ? "working" : task.state === "waiting" ? "waiting" : "idle" }),
					h.h1.attrs(sx(styles.title)).children(task.title),
					h.button.attrs({
						type: "button", "aria-pressed": String(task.flagged), "aria-label": "Flag", title: task.flagged ? "Unflag" : "Flag",
						...sx(styles.iconButton, task.flagged && styles.flagOn),
					}).on("click", TaskPageMessage.ClickedFlag()).children(icon("flag")),
					h.button.attrs({
						type: "button", "aria-label": "Browser and files", title: model.wide ? (showPanel ? "Hide browser and files" : "Show browser and files") : "Browser and files",
						"aria-pressed": model.wide ? String(showPanel) : undefined, ...sx(styles.iconButton, showPanel && styles.on),
					}).on("click", TaskPageMessage.ClickedPanel()).children(icon("panel")),
				),
				h.div.attrs(sx(styles.thread)).children(body),
				h.div.attrs(sx(styles.composer)).children(Composer(h, {
					key: task.id,
					props: {
						label: `Message ${assistant.name}`, placeholder: `Add to “${task.title}”`, outcome: model.send, running: false,
						agentId: `personal-assistant-composer:${task.id}`, attachments: true,
					},
					onEmit: {
						Sent: ({ text, request }) => TaskPageMessage.SentComposer(request === undefined ? { text } : { text, request }),
						Attached: () => undefined,
						RequestedStop: () => undefined, RequestedSchedule: () => undefined, PickedShortcut: () => undefined, RequestedEditLast: () => undefined, Drafted: () => undefined,
					},
				})),
			),
			showPanel && h.aside.attrs({ "aria-label": "Browser and files", ...sx(styles.panel) }).children(where("panel")),
			Sheet(h, {
				key: "work",
				open: !model.wide && model.sheetOpen,
				side: "bottom",
				title: "Browser and files",
				onRequestedClose: TaskPageMessage.RequestedCloseSheet(),
				children: !model.wide && model.sheetOpen ? [h.div.attrs(sx(styles.sheetBody)).children(h.div.attrs(sx(styles.sheetPanel)).children(where("sheet")))] : [],
			}),
		)
	},
})

export const TaskPage = TaskPageNoDeps.pipe(Component.provide(
	Layer.mergeAll(WatchThread.layer, SendFollowUp.layer, AnswerAsk.layer, FlagTask.layer, MarkTaskRead.layer, SelectTab.layer, CloseTab.layer).pipe(Layer.provide(AssistantsLive)),
))
