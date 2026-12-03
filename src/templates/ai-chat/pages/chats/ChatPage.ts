import { Command, Component, Router, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Duration, Effect, Layer, Schema, Stream } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../../../agent/Agent.ts"
import { Button } from "../../../../Button.ts"
import { ContextMeter } from "../../../../chat/ContextMeter.ts"
import { ModelPicker } from "../../../../chat/ModelPicker.ts"
import { PromptSuggestions, promptOf } from "../../../../chat/PromptSuggestions.ts"
import { speak } from "../../../../chat/ReadAloud.ts"
import { ShareConversation } from "../../../../chat/ShareConversation.ts"
import { VoiceInput } from "../../../../chat/VoiceInput.ts"
import { Dialog, DialogHeader } from "../../../../Dialog.ts"
import { Rating } from "../../../../domain/Chat.ts"
import { Composer, ComposerFile } from "../../../../kit/Composer.ts"
import { SidebarButton } from "../../../../kit/AppShell.ts"
import { ConversationViewport } from "../../../../kit/ConversationViewport.ts"
import { Empty, Skeleton } from "../../../../kit/States.ts"
import { type MessageAction, type ThreadMessage, ThreadView } from "../../../../kit/Thread.ts"
import { sx } from "../../../../Sx.ts"
import { color, font, radius, space } from "../../../../tokens.stylex.ts"
import { frame, TemplateIcon } from "../../../shared/Frame.ts"
import {
	type ChatNode, ChatsTag, contextOf, type Conversation, pathOf, ROOT, siblingOf, ToolCall, usageOf,
} from "../../domain/Chat.ts"
import { GetConversation } from "../../queries/GetConversation.ts"
import { GetSettings } from "../../queries/GetSettings.ts"
import { AiChatRoute, homeHref } from "../../routes.ts"
import { Chats, ChatsLive } from "../../services/Chats.ts"
import { assistant, me, suggestions } from "../../services/seed.ts"

// `/` and `/c/:id`: one chat. An empty chat greets the person and offers a few prompts; from the
// first message on, the answer streams in under it, following the newest words until the person
// scrolls up ("Jump to latest" brings them back). Stop keeps what was written. Retry writes another
// version, with this model or another, and "‹ 2 / 3 ›" moves between them; editing an earlier
// message starts a new branch from it. The composer takes files (pick, drop anywhere, or paste),
// talks (the mic), switches models, and shows how full the context window is.

export const ChatPageMessage = UiSchema.TaggedEnum({
	SentComposer: { text: Schema.String, files: Schema.Array(ComposerFile) },
	/** an agent sends a message as the person */
	RequestedSend: { text: Schema.String },
	PickedSuggestion: { prompt: Schema.String },
	RequestedStopComposer: {},
	RequestedActionThread: { message: Schema.String, action: Schema.String, body: Schema.optional(Schema.String), choice: Schema.optional(Schema.String), reasons: Schema.optional(Schema.Array(Schema.String)) },
	PickedModel: { model: Schema.String },
	RequestedDefaultModel: { model: Schema.String },
	RequestedSummaryContext: {},
	SpokeVoice: { audio: Schema.instanceOf(Blob), seconds: Schema.Number },
	FinishedVoice: { audio: Schema.instanceOf(Blob), seconds: Schema.Number },
	CancelledVoice: {},
	ClickedShare: {},
	RequestedCloseShare: {},
	RequestedLinkShare: { showName: Schema.Boolean },
	RequestedDeleteShare: {},
	ClickedClosePreview: {},
	ClickedDismissNotice: {},
	ClickedCancelQueued: {},
	StreamedAnswer: { id: Schema.String, chunk: Schema.Union([
		Schema.TaggedStruct("Thinking", { text: Schema.String }),
		Schema.TaggedStruct("Thought", { seconds: Schema.Number }),
		Schema.TaggedStruct("Step", { step: ToolCall }),
		Schema.TaggedStruct("Text", { text: Schema.String }),
	]) },
	CompletedAnswer: { id: Schema.String },
	SucceededTranscribe: { text: Schema.String, final: Schema.Boolean },
	FailedTranscribe: { reason: Schema.String },
	CompletedReadAloud: { id: Schema.String, spoken: Schema.Boolean },
	SucceededShare: {},
	SucceededSummarize: { id: Schema.String },
	FailedRequest: { reason: Schema.String },
	SettledChange: {},
})
type ChatPageMessage = typeof ChatPageMessage.Type

export const ChatPageEvents = UiSchema.TaggedEnum({
	/** open the share dialog for this chat */
	RequestedShare: {},
	RequestedCloseShare: {},
})

// --- commands --------------------------------------------------------------------------------------

const Attachments = Schema.Array(Schema.Struct({
	id: Schema.String, name: Schema.String, size: Schema.optional(Schema.Number), type: Schema.optional(Schema.String), preview: Schema.optional(Schema.String),
}))

const AskArgs = {
	conversation: Schema.String,
	model: Schema.String,
	user: Schema.optional(Schema.Struct({
		id: Schema.String,
		parent: Schema.NullOr(Schema.String),
		body: Schema.String,
		attachments: Schema.optional(Attachments),
	})),
	reply: Schema.Struct({ id: Schema.String, parent: Schema.String }),
}

/** Streams the answer in as it's written. Stopping it interrupts the stream; the service keeps what arrived. */
export class AskAssistant extends Command.Service<AskAssistant>()("ai-chat/AskAssistant", {
	args: AskArgs, success: ChatPageMessage, stream: true, invalidates: () => [ChatsTag],
}) {
	static readonly layer = this.toLayer(Chats.useSync((chats) => (request) =>
		chats.ask(request).pipe(
			Stream.map((chunk) => ChatPageMessage.StreamedAnswer({ id: request.reply.id, chunk })),
			Stream.concat(Stream.succeed(ChatPageMessage.CompletedAnswer({ id: request.reply.id }))),
		)))
}

/** Asks the chats again a moment after a change the stream doesn't report (a stop, a new chat). */
export class RefreshChats extends Command.Service<RefreshChats>()("ai-chat/RefreshChats", {
	invalidates: () => [ChatsTag], mode: "switch",
}) {
	static readonly layer = this.toLayer(() => Effect.sleep(Duration.millis(60)))
}

const change = <A, E>(effect: Effect.Effect<A, E>) =>
	effect.pipe(Effect.match({ onSuccess: () => ChatPageMessage.SettledChange(), onFailure: () => ChatPageMessage.FailedRequest({ reason: "That didn't save. Try again." }) }))

export class SelectVersion extends Command.Service<SelectVersion>()("ai-chat/SelectVersion", {
	args: { conversation: Schema.String, parent: Schema.String, child: Schema.String }, success: ChatPageMessage, mode: "queue", invalidates: () => [ChatsTag],
}) {
	static readonly layer = this.toLayer(Chats.useSync((chats) => ({ conversation, parent, child }) => change(chats.select(conversation, parent, child))))
}

export class RateAnswer extends Command.Service<RateAnswer>()("ai-chat/RateAnswer", {
	args: { conversation: Schema.String, message: Schema.String, rating: Schema.NullOr(Rating), reasons: Schema.Array(Schema.String), comment: Schema.String },
	success: ChatPageMessage, mode: "queue", invalidates: () => [ChatsTag],
}) {
	static readonly layer = this.toLayer(Chats.useSync((chats) => ({ conversation, message, rating, reasons, comment }) =>
		change(reasons.length > 0 || comment !== "" ? chats.feedback(conversation, message, reasons, comment) : chats.rate(conversation, message, rating))))
}

export class ChangeModel extends Command.Service<ChangeModel>()("ai-chat/ChangeModel", {
	args: { conversation: Schema.String, model: Schema.String }, success: ChatPageMessage, mode: "switch", invalidates: () => [ChatsTag],
}) {
	static readonly layer = this.toLayer(Chats.useSync((chats) => ({ conversation, model }) => change(chats.setModel(conversation, model))))
}

export class SaveDefaultModel extends Command.Service<SaveDefaultModel>()("ai-chat/SaveDefaultModel", {
	args: { model: Schema.String }, success: ChatPageMessage, invalidates: () => [],
}) {
	static readonly layer = this.toLayer(Chats.useSync((chats) => ({ model }) =>
		change(Effect.flatMap(chats.settings, (settings) => chats.saveSettings({ ...settings, defaultModel: model })))))
}

export class ShareChat extends Command.Service<ShareChat>()("ai-chat/ShareChat", {
	args: { id: Schema.String, showName: Schema.NullOr(Schema.Boolean) }, success: ChatPageMessage, invalidates: () => [ChatsTag],
}) {
	static readonly layer = this.toLayer(Chats.useSync((chats) => ({ id, showName }) =>
		(showName === null ? chats.unshare(id) : Effect.asVoid(chats.share(id, showName))).pipe(Effect.match({
			onSuccess: () => ChatPageMessage.SucceededShare(),
			onFailure: () => ChatPageMessage.FailedRequest({ reason: "The link didn't change. Try again." }),
		}))))
}

export class SummarizeChat extends Command.Service<SummarizeChat>()("ai-chat/SummarizeChat", {
	args: { id: Schema.String, into: Schema.String }, success: ChatPageMessage, invalidates: () => [ChatsTag],
}) {
	static readonly layer = this.toLayer(Chats.useSync((chats) => ({ id, into }) =>
		chats.summarize(id, into).pipe(Effect.match({
			onSuccess: (created) => ChatPageMessage.SucceededSummarize({ id: created }),
			onFailure: () => ChatPageMessage.FailedRequest({ reason: "Couldn't start the new chat. Try again." }),
		}))))
}

/** Turns speech into text: `final` for the whole recording, otherwise the words heard so far. */
export class Transcribe extends Command.Service<Transcribe>()("ai-chat/Transcribe", {
	args: { audio: Schema.instanceOf(Blob), seconds: Schema.Number, final: Schema.Boolean }, success: ChatPageMessage, mode: "switch",
}) {
	static readonly layer = this.toLayer(Chats.useSync((chats) => ({ audio, seconds, final }) =>
		chats.transcribe(audio, seconds).pipe(Effect.match({
			onSuccess: (text) => ChatPageMessage.SucceededTranscribe({ text, final }),
			onFailure: ({ reason }) => (final ? ChatPageMessage.FailedTranscribe({ reason }) : ChatPageMessage.SucceededTranscribe({ text: "", final })),
		}))))
}

/** Reads an answer aloud with the browser's voice; Stop interrupts it. */
export class ReadAnswer extends Command.Service<ReadAnswer>()("ai-chat/ReadAnswer", {
	args: { id: Schema.String, text: Schema.String }, success: ChatPageMessage, mode: "switch",
}) {
	static readonly layer = this.toLayer(({ id, text }) =>
		Effect.map(speak(text), (result) => ChatPageMessage.CompletedReadAloud({ id, spoken: result === "ended" })))
}

// --- model -----------------------------------------------------------------------------------------

const Working = Schema.Struct({
	id: Schema.String,
	parent: Schema.String,
	/** the person's message this answers, until the chat has it */
	user: Schema.NullOr(Schema.Struct({ id: Schema.String, parent: Schema.NullOr(Schema.String), body: Schema.String, attachments: Schema.optional(Attachments) })),
	model: Schema.String,
	body: Schema.String,
	thinking: Schema.String,
	seconds: Schema.Number,
	steps: Schema.Array(ToolCall),
	status: Schema.Literals(["running", "done", "stopped"]),
})
type Working = typeof Working.Type

const ChatPageModel = Schema.Struct({
	working: Schema.NullOr(Working),
	/** versions picked here and not stored yet: under each parent, the child that shows */
	picked: Schema.Record(Schema.String, Schema.String),
	rated: Schema.Record(Schema.String, Schema.NullOr(Rating)),
	/** the model picked before the chat stored it */
	model: Schema.NullOr(Schema.String),
	/** numbers this page's new messages */
	sent: Schema.Number,
	/** the newest message the person sent, for the viewport to jump to */
	latest: Schema.NullOr(Schema.String),
	heard: Schema.String,
	speaking: Schema.NullOr(Schema.String),
	shareBusy: Schema.Boolean,
	preview: Schema.NullOr(Schema.Struct({ code: Schema.String, language: Schema.String })),
	notice: Schema.NullOr(Schema.String),
	/** what the person sent while an answer was still being written: it goes once that answer ends */
	queued: Schema.NullOr(Schema.Struct({ text: Schema.String, files: Schema.Array(ComposerFile) })),
})
type ChatPageModel = typeof ChatPageModel.Type

const ChatPageProps = Schema.Struct({
	/** the chat's id; for a new chat, the id it gets once the first message is sent */
	id: Schema.String,
	/** nothing sent yet: the chat doesn't exist until the first message */
	fresh: Schema.Boolean,
	now: Schema.String,
	/** a fresh id for "Start a new chat with a summary" */
	nextId: Schema.String,
	/** the share dialog is open; the app owns it, so the sidebar's Share can open it too */
	sharing: Schema.Boolean,
	/** the app shell's sidebar: on a phone the header's first button opens it */
	sidebarId: Schema.optional(Schema.String),
})
type ChatPageProps = typeof ChatPageProps.Type

// --- styles ----------------------------------------------------------------------------------------

const narrow = "@container (max-width: 640px)"
const styles = stylex.create({
	page: { display: "grid", gridTemplateRows: "auto minmax(0, 1fr) auto", height: "100%", minHeight: 0, minWidth: 0, containerType: "inline-size", backgroundColor: color.panel },
	bar: {
		display: "flex",
		alignItems: "center",
		gap: space.sm,
		minHeight: 52,
		paddingInline: { default: space.xl, [narrow]: space.md },
		borderBottomWidth: 1,
		borderBottomStyle: "solid",
		borderBottomColor: { default: "transparent", ":is([data-scrolled])": color.line },
	},
	title: { flexGrow: 1, minWidth: 0, margin: 0, fontSize: font.base, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	column: { boxSizing: "border-box", width: "100%", maxWidth: "48rem", marginInline: "auto", paddingInline: { default: space.xl, [narrow]: space.md } },
	thread: { paddingBlock: space.xl },
	dock: { paddingBottom: { default: space.lg, [narrow]: space.sm }, paddingTop: space.xs },
	hint: { margin: 0, marginTop: space.sm, color: color.faint, fontSize: font.xs, textAlign: "center" },
	hero: { display: "flex", flexDirection: "column", justifyContent: "center", gap: space.xl, minHeight: 0, overflowY: "auto", paddingBlock: space.xxl },
	greeting: { margin: 0, fontSize: { default: 28, [narrow]: font.xl }, fontWeight: 600, letterSpacing: "-0.02em", textAlign: "center", textWrap: "balance" },
	notice: {
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		gap: space.md,
		margin: 0,
		marginBottom: space.sm,
		paddingBlock: space.sm,
		paddingInline: space.lg,
		borderRadius: radius.md,
		backgroundColor: `color-mix(in srgb, ${color.danger} 10%, ${color.panel})`,
		color: color.fg,
		fontSize: font.sm,
	},
	queued: { display: "flex", alignItems: "center", gap: space.md, margin: 0, marginBottom: space.sm, paddingInline: space.lg, color: color.muted, fontSize: font.sm },
	queuedText: { flexGrow: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	frameBox: { display: "block", width: "100%", height: "min(60dvh, 480px)", borderWidth: 0, borderRadius: radius.md, backgroundColor: "white" },
	loading: { padding: space.xl },
})

// --- logic -----------------------------------------------------------------------------------------

const ChatPageAgent = Agent.contract({
	component: "ChatPage",
	message: ChatPageMessage,
	id: () => "ai-chat-page",
	label: () => "Chat",
	snapshot: {
		schema: Schema.Struct({ chat: Schema.String, answering: Schema.Boolean, model: Schema.NullOr(Schema.String) }),
		from: (model: ChatPageModel, props: ChatPageProps) => ({ chat: props.id, answering: model.working?.status === "running", model: model.model }),
	},
	actions: {
		RequestedSend: { description: "Send a message in this chat as the person" },
		RequestedStopComposer: { description: "Stop the answer being written", enabled: (model) => model.working?.status === "running" },
		PickedModel: { description: "Answer with another model, by id" },
	},
})

type Queries = {
	readonly conversation: AsyncResult.AsyncResult<Conversation, unknown>
	readonly settings: AsyncResult.AsyncResult<{ readonly settings: { readonly defaultModel: string }; readonly models: ReadonlyArray<{ readonly id: string; readonly name: string }> }, unknown>
}
type Self = { readonly model: ChatPageModel; readonly props: ChatPageProps; readonly queries: Queries }

const stored = ($: { readonly queries: Queries }) => AsyncResult.getOrElse($.queries.conversation, () => undefined)

const modelOf = ($: Self) =>
	$.model.model ?? stored($)?.model ?? AsyncResult.getOrElse($.queries.settings, () => undefined)?.settings.defaultModel ?? "quill-4"

/** Every message, stored and on its way, and which version shows under each parent. */
const treeOf = (conversation: Conversation | undefined, model: ChatPageModel) => {
	const nodes: Array<ChatNode> = [...(conversation?.nodes ?? [])]
	const has = new Set(nodes.map((n) => n.id))
	const picked: Record<string, string> = { ...model.picked }
	const w = model.working
	if (w !== null && !has.has(w.id)) {
		if (w.user !== null && !has.has(w.user.id)) {
			const { attachments, ...user } = w.user
			nodes.push({ ...user, role: "user", at: "", ...(attachments === undefined ? {} : { attachments }) })
			picked[w.user.parent ?? ROOT] = w.user.id
		}
		nodes.push({
			id: w.id, parent: w.parent, role: "assistant", body: w.body, at: "", model: w.model,
			...(w.thinking === "" ? {} : { reasoning: { text: w.thinking, seconds: w.seconds } }),
			...(w.steps.length === 0 ? {} : { steps: w.steps }),
			...(w.status === "stopped" ? { end: { status: "stopped" as const, reason: "Stopped" } } : {}),
		})
		picked[w.parent] = w.id
	}
	return { nodes, selected: conversation?.selected ?? {}, picked }
}

/** Sends the person's message after `parent` (the end of the path, or an edited message's parent), and asks for an answer. */
const ask = ($: Self, text: string, parent: string | null, attachments: ReadonlyArray<ComposerFile> = []) => {
	const body = text.trim()
	if ((body === "" && attachments.length === 0) || $.model.working?.status === "running") return undefined
	const n = $.model.sent
	const userId = `${$.props.id}-m${Date.parse($.props.now).toString(36)}-${n}`
	const replyId = `${userId}-a`
	const model = modelOf($)
	const files = attachments.map((f) => ({
		id: `${userId}-${f.id}`, name: f.name, size: f.size, type: f.type, ...(f.preview === null ? {} : { preview: f.preview }),
	}))
	const user = { id: userId, parent, body: body === "" ? "What's in this file?" : body, ...(files.length === 0 ? {} : { attachments: files }) }
	return {
		model: {
			...$.model,
			sent: n + 1,
			latest: userId,
			notice: null,
			working: { id: replyId, parent: userId, user, model, body: "", thinking: "", seconds: 0, steps: [], status: "running" as const },
		},
		commands: [
			AskAssistant.make({ conversation: $.props.id, model, user, reply: { id: replyId, parent: userId } }),
			RefreshChats.make(),
			...($.props.fresh ? [Router.replace(AiChatRoute, AiChatRoute.Chat({ params: { id: $.props.id } })).pipe(Command.asNoop)] : []),
		],
	}
}

const pathEnd = ($: Self) => {
	const tree = treeOf(stored($), $.model)
	return pathOf(tree.nodes, tree.selected, tree.picked).at(-1)?.node.id ?? null
}

/** Another answer to `parent`, by `model`. */
const retry = ($: Self, parent: string, model: string) => {
	if ($.model.working?.status === "running") return undefined
	const replyId = `${parent}-r${Date.parse($.props.now).toString(36)}-${$.model.sent}`
	return {
		model: { ...$.model, sent: $.model.sent + 1, working: { id: replyId, parent, user: null, model, body: "", thinking: "", seconds: 0, steps: [], status: "running" as const } },
		command: AskAssistant.make({ conversation: $.props.id, model, reply: { id: replyId, parent } }),
	}
}

const mapWorking = (model: ChatPageModel, id: string, f: (w: Working) => Working) =>
	model.working === null || model.working.id !== id ? model.working : f(model.working)

export const ChatPageNoDeps = Html.component({
	name: "ChatPage",
	props: ChatPageProps,
	model: ChatPageModel,
	message: ChatPageMessage,
	queries: {
		conversation: { query: GetConversation, args: ({ props, model }) => (props.fresh && model.sent === 0 ? undefined : { id: props.id }) },
		settings: { query: GetSettings, args: () => ({}) },
	},
	events: ChatPageEvents,
	restore: (model) => ({ ...model, working: null, speaking: null, shareBusy: false, heard: "", preview: null }),
}).make({
	init: () => ({ working: null, picked: {}, rated: {}, model: null, sent: 0, latest: null, heard: "", speaking: null, shareBusy: false, preview: null, notice: null, queued: null }),
	subscriptions: ($) => [ChatPageAgent($)],
	update: {
		SentComposer: ($, { text, files }) => {
			// sent while an answer streams: it waits its turn, as the composer said ("to queue")
			if ($.model.working?.status === "running") {
				return $.evolve({ queued: (q) => q === null ? { text, files } : { text: `${q.text}\n\n${text}`, files: [...q.files, ...files] } })
			}
			const next = ask($, text, pathEnd($), files)
			return next === undefined ? $.model : $.set(next.model).run(...next.commands)
		},
		RequestedSend: ($, { text }) => {
			const next = ask($, text, pathEnd($))
			return next === undefined ? $.model : $.set(next.model).run(...next.commands)
		},
		PickedSuggestion: ($, { prompt }) => {
			const next = ask($, prompt, pathEnd($))
			return next === undefined ? $.model : $.set(next.model).run(...next.commands)
		},
		RequestedStopComposer: ($) => {
			const w = $.model.working
			if (w?.status !== "running") return $.model
			const working = { ...w, status: "stopped" as const }
			const stopped = $.evolve({ working }).run(Command.interrupt(AskAssistant), RefreshChats.make())
			// a message queued behind the stopped answer goes now: stopping was making room for it
			const queued = $.model.queued
			if (queued === null) return stopped
			const settled = { ...$, model: { ...$.model, working, queued: null } }
			const next = ask(settled, queued.text, pathEnd(settled), queued.files)
			return next === undefined ? stopped : $.set(next.model).run(Command.interrupt(AskAssistant), ...next.commands)
		},
		StreamedAnswer: ($, { id, chunk }) => {
			const working = mapWorking($.model, id, (w) => {
				if (w.status !== "running") return w
				switch (chunk._tag) {
					case "Thinking": return { ...w, thinking: w.thinking + chunk.text }
					case "Thought": return { ...w, seconds: chunk.seconds }
					case "Step": return { ...w, steps: [...w.steps.filter((s) => s.id !== chunk.step.id), chunk.step] }
					case "Text": return { ...w, body: w.body + chunk.text }
				}
			})
			return working === $.model.working ? $.model : $.evolve({ working })
		},
		CompletedAnswer: ($, { id }) => {
			const working = mapWorking($.model, id, (w) => (w.status === "running" ? { ...w, status: "done" as const } : w))
			const queued = $.model.queued
			if (queued === null || working?.status === "running") return $.evolve({ working })
			const settled = { ...$, model: { ...$.model, working, queued: null } }
			const next = ask(settled, queued.text, pathEnd(settled), queued.files)
			return next === undefined ? $.evolve({ working, queued: null }) : $.set(next.model).run(...next.commands)
		},
		ClickedCancelQueued: ($) => $.evolve({ queued: null }),
		RequestedActionThread: ($, { message, action, body, choice, reasons }) => {
			const conversation = stored($)
			const tree = treeOf(conversation, $.model)
			const node = tree.nodes.find((n) => n.id === message)
			if (node === undefined) return $.model
			switch (action) {
				case "retry": {
					if (node.parent === null) return $.model
					const next = retry($, node.parent, choice ?? modelOf($))
					return next === undefined ? $.model : $.set(next.model).run(next.command)
				}
				case "edit": {
					const next = body === undefined ? undefined : ask($, body, node.parent)
					return next === undefined ? $.model : $.set(next.model).run(...next.commands)
				}
				case "previous-branch":
				case "next-branch": {
					const sibling = siblingOf(tree.nodes, message, action === "previous-branch" ? -1 : 1)
					if (sibling === undefined) return $.model
					const parent = node.parent ?? ROOT
					return $.evolve({ picked: (all) => ({ ...all, [parent]: sibling.id }) })
						.run(SelectVersion.make({ conversation: $.props.id, parent, child: sibling.id }))
				}
				case "good":
				case "bad": {
					const current = message in $.model.rated ? $.model.rated[message] : node.feedback
					const rating = current === action ? null : action
					return $.evolve({ rated: (all) => ({ ...all, [message]: rating }) })
						.run(RateAnswer.make({ conversation: $.props.id, message, rating, reasons: [], comment: "" }))
				}
				case "feedback":
					return $.evolve({ notice: null }).run(RateAnswer.make({ conversation: $.props.id, message, rating: "bad", reasons: reasons ?? [], comment: body ?? "" }))
				case "speak":
					return $.model.speaking === message
						? $.evolve({ speaking: null }).run(Command.interrupt(ReadAnswer))
						: $.evolve({ speaking: message }).run(ReadAnswer.make({ id: message, text: node.body }))
				case "run-code":
					return body === undefined ? $.model : $.evolve({ preview: { code: body, language: choice ?? "html" } })
				default:
					return $.model
			}
		},
		PickedModel: ($, { model }) => {
			const exists = stored($) !== undefined
			return exists ? $.evolve({ model }).run(ChangeModel.make({ conversation: $.props.id, model })) : $.evolve({ model })
		},
		RequestedDefaultModel: ($, { model }) => $.run(SaveDefaultModel.make({ model })),
		RequestedSummaryContext: ($) => $.run(SummarizeChat.make({ id: $.props.id, into: $.props.nextId })),
		SucceededSummarize: ($, { id }) => $.run(Router.push(AiChatRoute, AiChatRoute.Chat({ params: { id } })).pipe(Command.asNoop)),
		SpokeVoice: ($, { audio, seconds }) => $.run(Transcribe.make({ audio, seconds, final: false })),
		FinishedVoice: ($, { audio, seconds }) => $.run(Transcribe.make({ audio, seconds, final: true })),
		CancelledVoice: ($) => $.evolve({ heard: "" }).run(Command.interrupt(Transcribe)),
		SucceededTranscribe: ($, { text, final }) => {
			if (!final) return $.evolve({ heard: text })
			const next = ask({ ...$, model: { ...$.model, heard: "" } }, text, pathEnd($))
			return next === undefined ? $.evolve({ heard: "" }) : $.set(next.model).run(...next.commands)
		},
		FailedTranscribe: ($, { reason }) => $.evolve({ heard: "", notice: reason }),
		CompletedReadAloud: ($, { id, spoken }) =>
			$.model.speaking !== id ? $.model : $.evolve({ speaking: null, notice: spoken ? null : "This browser can't read aloud." }),
		ClickedShare: ($) => $.emit(ChatPageEvents.RequestedShare()),
		RequestedCloseShare: ($) => $.emit(ChatPageEvents.RequestedCloseShare()),
		RequestedLinkShare: ($, { showName }) => $.evolve({ shareBusy: true }).run(ShareChat.make({ id: $.props.id, showName })),
		RequestedDeleteShare: ($) => $.evolve({ shareBusy: true }).run(ShareChat.make({ id: $.props.id, showName: null })),
		SucceededShare: ($) => $.evolve({ shareBusy: false }),
		ClickedClosePreview: ($) => $.evolve({ preview: null }),
		ClickedDismissNotice: ($) => $.evolve({ notice: null }),
		FailedRequest: ($, { reason }) => $.evolve({ notice: reason, shareBusy: false }),
		SettledChange: ($) => $.model,
	},
	view: (h, model) => {
		const { id, fresh, now } = h.props
		const result = h.queries.conversation
		const conversation = AsyncResult.getOrElse(result, () => undefined)
		const settingsResult = AsyncResult.getOrElse(h.queries.settings, () => undefined)
		const models = settingsResult?.models ?? []
		const current = model.model ?? conversation?.model ?? settingsResult?.settings.defaultModel ?? "quill-4"
		const missing = AsyncResult.isFailure(result) && model.working === null
		if (missing) {
			return h.div.attrs(sx(frame.page)).children(
				Empty(h, { heading: "h2", title: "This chat doesn't exist", hint: "It may have been deleted, or the link is mistyped.", actions: [h.a.attrs({ href: homeHref }).children("Start a new chat")] }),
			)
		}
		const loading = !fresh && conversation === undefined && model.working === null
		const tree = treeOf(conversation, model)
		const path = pathOf(tree.nodes, tree.selected, tree.picked)
		const running = model.working?.status === "running"
		const others = models.filter((m) => m.id !== current)
		const nameOf = (modelId: string | undefined) => models.find((m) => m.id === modelId)?.name
		const messages: ReadonlyArray<ThreadMessage> = path.map(({ node, index, count }) => {
			const live = model.working !== null && node.id === model.working.id
			const streaming = live && model.working?.status === "running"
			const mine = node.role === "user"
			const feedback = node.id in model.rated ? model.rated[node.id] ?? undefined : node.feedback
			const actions: ReadonlyArray<MessageAction> = streaming ? [] : mine
				? [{ id: "edit", label: "Edit" }, { id: "copy", label: "Copy", consequential: false }]
				: [
					{ id: "copy", label: "Copy", consequential: false },
					{ id: "retry", label: "Try again", choices: others.map((m) => ({ id: m.id, label: m.name })) },
					{ id: "good", label: "Good answer" },
					{ id: "bad", label: "Bad answer" },
					{ id: "speak", label: model.speaking === node.id ? "Stop reading" : "Read aloud", icon: model.speaking === node.id ? "stop" : "speak", pressed: model.speaking === node.id, consequential: false },
				]
			return {
				id: node.id,
				actor: mine ? me : assistant,
				body: node.body,
				at: node.at === "" ? now : node.at,
				...(node.attachments === undefined ? {} : { attachments: node.attachments }),
				...(node.reasoning === undefined
					? streaming && node.body === "" ? { reasoning: { thinking: true } } : {}
					: { reasoning: { text: node.reasoning.text, ...(streaming && node.body === "" ? { thinking: true } : { seconds: node.reasoning.seconds }) } }),
				...(node.steps === undefined ? {} : { steps: node.steps }),
				...(feedback === undefined ? {} : { feedback }),
				...(node.end === undefined ? {} : { end: node.end }),
				...(streaming ? { streaming: true } : {}),
				...(mine || nameOf(node.model) === undefined ? {} : { meta: nameOf(node.model)! }),
				...(count > 1 ? { branch: { index, count } } : {}),
				actions,
			}
		})
		const empty = messages.length === 0 && !loading
		const usage = usageOf(path.map((p) => p.node), settingsResult?.settings, contextOf(models, current))
		const composer = Composer(h, {
			key: `composer:${id}`,
			props: {
				label: "Message the assistant",
				agentId: "ai-chat-composer",
				placeholder: empty ? "Ask anything" : "Reply…",
				attachments: true,
				dropAnywhere: true,
				running,
				busy: running,
				autoFocus: true,
				hints: false,
			},
			onEmit: {
				Sent: ({ text, files }) => ChatPageMessage.SentComposer({ text, files: files ?? [] }),
				Attached: () => undefined,
				RequestedStop: () => ChatPageMessage.RequestedStopComposer(),
				RequestedSchedule: () => undefined, PickedShortcut: () => undefined, RequestedEditLast: () => undefined,
				Drafted: () => undefined,
			},
			slots: {
				tools: [
					models.length > 0 && ModelPicker(h, {
						props: { models, value: current, defaultModel: settingsResult?.settings.defaultModel ?? current, side: "top", agentId: "ai-chat-model" },
						onEmit: { Picked: ({ model: picked }) => ChatPageMessage.PickedModel({ model: picked }), RequestedDefault: ({ model: picked }) => ChatPageMessage.RequestedDefaultModel({ model: picked }) },
					}),
					VoiceInput(h, {
						props: { transcript: model.heard, disabled: running },
						onEmit: {
							Started: () => undefined,
							Spoke: ({ audio, seconds }) => ChatPageMessage.SpokeVoice({ audio, seconds }),
							Finished: ({ audio, seconds }) => ChatPageMessage.FinishedVoice({ audio, seconds }),
							Cancelled: () => ChatPageMessage.CancelledVoice(),
						},
					}),
					!empty && ContextMeter(h, {
						props: { usage, showPercent: true },
						onEmit: { RequestedSummary: () => ChatPageMessage.RequestedSummaryContext() },
					}),
				],
			},
		})
		const notice = model.notice !== null && h.p.key("notice").attrs({ role: "alert", ...sx(styles.notice) }).children(
			model.notice,
			Button(h, { size: "sm", emphasis: "ghost" }).on("click", ChatPageMessage.ClickedDismissNotice()).children("Dismiss"),
		)
		const queued = model.queued !== null && h.p.key("queued").attrs({ role: "status", ...sx(styles.queued) }).children(
			h.span.attrs(sx(styles.queuedText)).children(`Sends next: ${model.queued.text}`),
			Button(h, { size: "sm", emphasis: "ghost" }).on("click", ChatPageMessage.ClickedCancelQueued()).children("Cancel"),
		)
		const title = conversation?.title ?? (fresh ? "New chat" : "")
		return h.div.attrs(sx(styles.page)).children(
			h.header.attrs(sx(styles.bar)).children(
				h.props.sidebarId !== undefined && SidebarButton(h, { sidebarId: h.props.sidebarId, label: "Show chats" }),
				h.h1.attrs(sx(styles.title)).children(title),
				!empty && conversation !== undefined && Button(h, { emphasis: "ghost", size: "sm" })
					.attrs({ "aria-label": "Share chat", title: "Share" })
					.on("click", ChatPageMessage.ClickedShare())
					.children(TemplateIcon(h, "globe"), h.span.attrs(sx(frame.hideNarrow)).children("Share")),
			),
			loading
				? h.div.attrs(sx(styles.loading)).children(Skeleton(h, { label: "Loading the chat", shape: "rows", count: 5 }))
				: empty
					? h.div.key("hero").attrs(sx(styles.hero)).children(
						h.div.attrs(sx(styles.column)).children(h.h2.attrs(sx(styles.greeting)).children("What can I help with?")),
						h.div.attrs(sx(styles.column)).children(notice, composer),
						h.div.attrs(sx(styles.column)).children(PromptSuggestions(h, { suggestions, onPick: (s) => ChatPageMessage.PickedSuggestion({ prompt: promptOf(s) }) })),
					)
					: ConversationViewport(h, {
						key: `viewport:${id}`,
						props: { label: "Conversation", ...(model.latest === null ? {} : { latest: model.latest }) },
						onEmit: { ReachedStart: () => undefined },
						slots: {
							content: h.div.attrs(sx(styles.column, styles.thread)).children(
								ThreadView(h, {
									key: `thread:${id}`,
									props: {
										messages,
										me: me.id,
										label: "Messages",
										agentId: "ai-chat-thread",
										actionsBelow: true,
										runnable: [{ language: "html", label: "Preview" }, { language: "svg", label: "Preview" }],
									},
									onEmit: { RequestedAction: (event) => ChatPageMessage.RequestedActionThread(event) },
								}),
							),
						},
					}),
			!empty && h.div.key("dock").attrs(sx(styles.column, styles.dock)).children(
				notice,
				queued,
				composer,
				h.p.attrs(sx(styles.hint)).children("Answers can be wrong. Check what matters."),
			),
			conversation !== undefined && ShareConversation(h, {
				props: { open: h.props.sharing, title: conversation.title, messages: path.length, link: conversation.link, now, busy: model.shareBusy },
				onEmit: {
					RequestedClose: () => ChatPageMessage.RequestedCloseShare(),
					RequestedLink: ({ showName }) => ChatPageMessage.RequestedLinkShare({ showName }),
					RequestedUpdate: ({ showName }) => ChatPageMessage.RequestedLinkShare({ showName }),
					RequestedDelete: () => ChatPageMessage.RequestedDeleteShare(),
				},
			}),
			Dialog(h, {
				open: model.preview !== null,
				onClose: ChatPageMessage.ClickedClosePreview(),
				label: "Preview",
				size: "lg",
				children: [
					DialogHeader(h, { title: "Preview", description: "The code runs in a sandbox with no access to this page." }),
					model.preview !== null && h.iframe.attrs({ title: "Preview", sandbox: "allow-scripts", srcdoc: model.preview.code, ...sx(styles.frameBox) }),
				],
			}),
		)
	},
})

export const ChatPage = ChatPageNoDeps.pipe(Component.provide(
	Layer.mergeAll(
		GetConversation.layer, GetSettings.layer, AskAssistant.layer, RefreshChats.layer, SelectVersion.layer, RateAnswer.layer, ChangeModel.layer,
		SaveDefaultModel.layer, ShareChat.layer, SummarizeChat.layer, Transcribe.layer, ReadAnswer.layer,
	).pipe(Layer.provide(ChatsLive)),
))
