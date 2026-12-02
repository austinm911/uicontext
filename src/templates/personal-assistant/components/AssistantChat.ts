import { Command, Component, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Layer, Schema, Stream as EffectStream } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../../agent/Agent.ts"
import { Composer } from "../../../kit/Composer.ts"
import { ConversationViewport } from "../../../kit/ConversationViewport.ts"
import { Skeleton } from "../../../kit/States.ts"
import { Stream, type StreamStatus } from "../../../kit/Stream.ts"
import { Summary } from "../../../kit/Summary.ts"
import { type ThreadMessage, ThreadViewWithBodies } from "../../../kit/Thread.ts"
import { sx } from "../../../Sx.ts"
import { space } from "../../../tokens.stylex.ts"
import { assistant, briefId, ConversationTag, person, timeZone } from "../domain/Assistant.ts"
import { GetConversation } from "../queries/GetConversation.ts"
import { Assistant, AssistantLive } from "../services/Assistant.ts"

// The conversation with the assistant: the thread, the reply it is writing (streamed from the
// service a few words at a time, with Stop), and the composer. The morning brief is drawn as a
// summary card. The question shows at once; both messages settle from the conversation query.

export const AssistantChatMessage = UiSchema.TaggedEnum({
	SentComposer: { text: Schema.String },
	/** an agent asks the assistant on the person's behalf */
	RequestedAsk: { text: Schema.String },
	RequestedStopComposer: {},
	StreamedAskAssistant: { replyId: Schema.String, text: Schema.String },
	CompletedAskAssistant: { replyId: Schema.String },
})
type AssistantChatMessage = typeof AssistantChatMessage.Type

/** Streams the assistant's reply into the chat, a piece at a time. */
export class AskAssistant extends Command.Service<AskAssistant>()("personal-assistant/AskAssistant", {
	args: { id: Schema.String, replyId: Schema.String, text: Schema.String, at: Schema.String },
	success: AssistantChatMessage,
	stream: true,
	invalidates: () => [ConversationTag],
}) {
	static readonly layer = this.toLayer(Assistant.useSync((service) => (question) =>
		service.ask(question).pipe(
			EffectStream.map((text) => AssistantChatMessage.StreamedAskAssistant({ replyId: question.replyId, text })),
			EffectStream.concat(EffectStream.succeed(AssistantChatMessage.CompletedAskAssistant({ replyId: question.replyId }))),
		)))
}

const Pending = Schema.Struct({
	id: Schema.String,
	replyId: Schema.String,
	text: Schema.String,
	at: Schema.String,
	reply: Schema.String,
	status: Schema.Literals(["waiting", "streaming", "succeeded", "stopped"]),
})
const AssistantChatModel = Schema.Struct({ pending: Schema.NullOr(Pending) })
type AssistantChatModel = typeof AssistantChatModel.Type
const AssistantChatProps = Schema.Struct({
	now: Schema.String,
	/** the conversation's height; the chat page gives it more room than Today */
	height: Schema.Number,
})
type AssistantChatProps = typeof AssistantChatProps.Type

const styles = stylex.create({
	root: { display: "grid", gap: space.md, minWidth: 0 },
})

const replying = (model: AssistantChatModel, messages: ReadonlyArray<ThreadMessage>) =>
	model.pending !== null && (model.pending.status === "waiting" || model.pending.status === "streaming"
		|| !messages.some((m) => m.id === model.pending?.replyId))

const AssistantChatAgent = Agent.contract({
	component: "AssistantChat",
	message: AssistantChatMessage,
	id: () => "personal-assistant-chat",
	label: () => "Conversation with Lumen",
	snapshot: {
		schema: Schema.Struct({ replying: Schema.Boolean }),
		from: (model: AssistantChatModel, _props: AssistantChatProps) => ({ replying: model.pending !== null && (model.pending.status === "waiting" || model.pending.status === "streaming") }),
	},
	actions: {
		RequestedAsk: { description: "Ask the assistant a question about the person's day, calendar or tasks" },
	},
})

const ask = ($: { readonly model: AssistantChatModel; readonly props: AssistantChatProps; readonly queries: { readonly conversation: AsyncResult.AsyncResult<ReadonlyArray<ThreadMessage>, never> } }, raw: string) => {
	const text = raw.trim()
	const messages = AsyncResult.getOrElse($.queries.conversation, () => [])
	if (text === "" || !AsyncResult.isSuccess($.queries.conversation) || replying($.model, messages)) return undefined
	const id = `m${messages.length}`
	const replyId = `m${messages.length + 1}`
	const at = $.props.now
	return { pending: { id, replyId, text, at, reply: "", status: "waiting" as const }, command: AskAssistant.make({ id, replyId, text, at }) }
}

export const AssistantChatNoDeps = Html.component({
	name: "AssistantChat",
	props: AssistantChatProps,
	model: AssistantChatModel,
	message: AssistantChatMessage,
	queries: { conversation: { query: GetConversation, args: () => ({}) } },
	restore: () => ({ pending: null }),
}).make({
	init: () => ({ pending: null }),
	subscriptions: ($) => [AssistantChatAgent($)],
	update: {
		SentComposer: ($, { text }) => {
			const next = ask($, text)
			return next === undefined ? $.model : $.evolve({ pending: next.pending }).run(next.command)
		},
		RequestedAsk: ($, { text }) => {
			const next = ask($, text)
			return next === undefined ? $.model : $.evolve({ pending: next.pending }).run(next.command)
		},
		RequestedStopComposer: ($) => $.model.pending === null || $.model.pending.status === "succeeded" ? $.model
			: $.evolve({ pending: (p) => (p === null ? p : { ...p, status: "stopped" as const }) }).run(Command.interrupt(AskAssistant)),
		StreamedAskAssistant: ($, { replyId, text }) => $.model.pending?.replyId !== replyId ? $.model
			: $.evolve({ pending: (p) => (p === null ? p : { ...p, reply: p.reply + text, status: "streaming" as const }) }),
		CompletedAskAssistant: ($, { replyId }) => $.model.pending?.replyId !== replyId ? $.model
			: $.evolve({ pending: (p) => (p === null ? p : { ...p, status: "succeeded" as const }) }),
	},
	view: (h, model) => {
		const result = h.queries.conversation
		const stored = AsyncResult.getOrElse(result, () => [])
		const { pending } = model
		// the question shows at once; the reply shows here until the conversation has it
		const asked = pending !== null && !stored.some((m) => m.id === pending.id)
		const messages: ReadonlyArray<ThreadMessage> = asked ? [...stored, { id: pending.id, actor: person, at: pending.at, body: pending.text }] : stored
		const writing = pending !== null && !stored.some((m) => m.id === pending.replyId)
		const running = pending !== null && (pending.status === "waiting" || pending.status === "streaming")
		const status: StreamStatus = pending?.status ?? "waiting"
		return h.div.attrs(sx(styles.root)).children(
			!AsyncResult.isSuccess(result)
				? Skeleton(h, { label: "Loading the conversation", shape: "rows", count: 4 })
				: ConversationViewport(h, {
					key: "viewport", props: { label: "Conversation history", maxHeight: h.props.height },
					slots: { content: ThreadViewWithBodies(h, {
						key: "thread",
						props: { messages, label: "Assistant conversation", me: person.id, agentId: "personal-assistant-thread", timeZone,
							pendingActor: writing ? assistant : undefined },
						onEmit: () => undefined,
						slots: { pending: writing ? Stream(h, { status, text: pending.reply, waitingLabel: "Preparing a reply…",
							...(running ? { onStop: AssistantChatMessage.RequestedStopComposer() } : {}) }) : undefined },
						renderBody: (message) => message.id === briefId ? Summary(h, { key: briefId, props: {
							id: briefId, title: "Morning brief", text: message.body, status: "succeeded", sources: [], can: [], agentId: "personal-assistant-brief",
						} }) : undefined,
					}) },
				}),
			Composer(h, {
				key: "composer",
				props: { label: "Message your assistant", placeholder: "Ask about your day…", agentId: "personal-assistant-composer", running },
				onEmit: {
					Sent: ({ text }) => AssistantChatMessage.SentComposer({ text }),
					Attached: () => undefined,
					RequestedStop: () => AssistantChatMessage.RequestedStopComposer(),
				},
			}),
		)
	},
})

export const AssistantChat = AssistantChatNoDeps.pipe(Component.provide(Layer.mergeAll(GetConversation.layer, AskAssistant.layer).pipe(Layer.provide(AssistantLive))))
