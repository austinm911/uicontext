import { Command, Component, Router, Subscription, UiSchema } from "@effect/ui"
import { Html, HtmlSubscription } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Duration, Effect, Layer, Schema, Stream } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../../../agent/Agent.ts"
import type { Actor } from "../../../../domain/Actor.ts"
import { Button } from "../../../../Button.ts"
import { Dialog, DialogBody, DialogFooter, DialogHeader } from "../../../../Dialog.ts"
import { Channel, ChannelMessage } from "../../../../kit/Channel.ts"
import { ChannelHeader, ChannelTab, NotifyLevel } from "../../../../kit/ChannelHeader.ts"
import { Composer, ComposerFile } from "../../../../kit/Composer.ts"
import { AttachmentCards } from "../../../../kit/MessageCards.ts"
import { ProfileCard } from "../../../../kit/Presence.ts"
import { toggleReaction } from "../../../../kit/Reactions.ts"
import { Empty, Skeleton } from "../../../../kit/States.ts"
import { ThreadPane } from "../../../../kit/ThreadPane.ts"
import { sx } from "../../../../Sx.ts"
import { color, font, space } from "../../../../tokens.stylex.ts"
import { Conversation, type ConversationDetail, MessagesTag, MeTag, Person, WorkspaceTag } from "../../domain/Chat.ts"
import { GetConversation } from "../../queries/GetConversation.ts"
import { GetThread } from "../../queries/GetThread.ts"
import { conversationHref, dmsHref, homeHref, TeamChatRoute } from "../../routes.ts"
import { Chat, ChatLive } from "../../services/Chat.ts"
import { safeArea } from "../../../../safeArea.stylex.ts"

// `/c/:id` and `/c/:id/t/:thread`: one conversation. It opens at the "New" line when there's
// something unread (and marks it read), loads older messages as the reader scrolls up, and keeps
// their place. Sending shows the message at once, faded until the server has it, or with Retry if it
// didn't get there. Up in an empty composer edits the reader's last message; each conversation keeps
// its own draft. Threads open beside the conversation, or as their own screen on a phone, with
// "Also send to #channel". In a DM the other person answers (the sample's stand-in), typing first.

const PAGE = 60

export const ConversationPageMessage = UiSchema.TaggedEnum({
	LoadedConversation: {},
	SentComposer: { text: Schema.String, files: Schema.Array(ComposerFile) },
	SentReplyComposer: { text: Schema.String, broadcast: Schema.Boolean },
	DraftedComposer: { text: Schema.String },
	RequestedEditLastComposer: {},
	/** an agent posts in this conversation as the reader */
	RequestedPost: { text: Schema.String },
	RequestedOlderChannel: {},
	RequestedReactionChannel: { message: Schema.String, emoji: Schema.String, on: Schema.Boolean },
	RequestedOpenThreadChannel: { message: Schema.String },
	RequestedEditChannel: { message: Schema.String, body: Schema.String },
	RequestedDeleteChannel: { message: Schema.String },
	RequestedRetryChannel: { message: Schema.String },
	RequestedSaveChannel: { message: Schema.String, on: Schema.Boolean },
	RequestedMarkUnreadChannel: { message: Schema.String },
	RequestedActionChannel: { message: Schema.String, action: Schema.String },
	RequestedCloseThreadPane: {},
	RequestedTabHeader: { tab: ChannelTab },
	RequestedCallHeader: {},
	RequestedNotifyHeader: { level: NotifyLevel },
	RequestedMuteHeader: { muted: Schema.Boolean },
	ClickedConfirmDelete: {},
	ClosedDeleteDialog: {},
	ClickedCallPerson: {},
	PressedEscape: {},
	SucceededPostMessage: { id: Schema.String },
	FailedPostMessage: { id: Schema.String, reason: Schema.String },
	SettledWrite: { id: Schema.String },
	FailedEditMessage: { message: Schema.String, reason: Schema.String },
	StartedTyping: { actor: Schema.Struct({ id: Schema.String, name: Schema.String, kind: Schema.Literal("person") }) },
	CompletedAwaitAnswer: {},
})
type ConversationPageMessage = typeof ConversationPageMessage.Type

// --- commands ----------------------------------------------------------------------------------------

const PostArgs = {
	conversation: Schema.String,
	id: Schema.String,
	body: Schema.String,
	at: Schema.String,
	parent: Schema.optional(Schema.String),
	broadcast: Schema.optional(Schema.Boolean),
	files: Schema.optional(Schema.Array(Schema.Struct({ id: Schema.String, name: Schema.String, size: Schema.Number, type: Schema.String }))),
}

export class PostMessage extends Command.Service<PostMessage>()("team-chat/PostMessage", {
	args: PostArgs, success: ConversationPageMessage, mode: "queue", invalidates: () => [MessagesTag],
}) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => (post) =>
		chat.post(post).pipe(Effect.match({
			onSuccess: () => ConversationPageMessage.SucceededPostMessage({ id: post.id }),
			onFailure: ({ reason }) => ConversationPageMessage.FailedPostMessage({ id: post.id, reason }),
		}))))
}

export class EditMessage extends Command.Service<EditMessage>()("team-chat/EditMessage", {
	args: { id: Schema.String, body: Schema.String }, success: ConversationPageMessage, mode: "queue", invalidates: () => [MessagesTag],
}) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => (edit) =>
		chat.edit(edit).pipe(Effect.match({
			onSuccess: () => ConversationPageMessage.SettledWrite({ id: `edit:${edit.id}` }),
			onFailure: ({ reason }) => ConversationPageMessage.FailedEditMessage({ message: edit.id, reason }),
		}))))
}

export class DeleteMessage extends Command.Service<DeleteMessage>()("team-chat/DeleteMessage", {
	args: { id: Schema.String }, success: ConversationPageMessage, invalidates: () => [MessagesTag],
}) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => ({ id }) => Effect.as(chat.remove(id), ConversationPageMessage.SettledWrite({ id: `delete:${id}` }))))
}

export class ReactToMessage extends Command.Service<ReactToMessage>()("team-chat/ReactToMessage", {
	args: { message: Schema.String, emoji: Schema.String, on: Schema.Boolean, key: Schema.String }, success: ConversationPageMessage, mode: "queue", invalidates: () => [MessagesTag],
}) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => ({ key, ...reaction }) => Effect.as(chat.react(reaction), ConversationPageMessage.SettledWrite({ id: key }))))
}

export class SaveMessage extends Command.Service<SaveMessage>()("team-chat/SaveMessage", {
	args: { message: Schema.String, on: Schema.Boolean }, success: ConversationPageMessage, invalidates: () => [MessagesTag],
}) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => (save) => Effect.as(chat.save(save), ConversationPageMessage.SettledWrite({ id: `save:${save.message}` }))))
}

export class MarkRead extends Command.Service<MarkRead>()("team-chat/MarkRead", {
	args: { conversation: Schema.String, message: Schema.NullOr(Schema.String) }, mode: "switch", invalidates: () => [WorkspaceTag],
}) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => (read) => chat.markRead(read)))
}

export class MarkUnread extends Command.Service<MarkUnread>()("team-chat/MarkUnread", {
	args: { conversation: Schema.String, message: Schema.String }, invalidates: () => [WorkspaceTag, MessagesTag],
}) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => (unread) => chat.markUnread(unread)))
}

export class MarkThreadRead extends Command.Service<MarkThreadRead>()("team-chat/MarkThreadRead", {
	args: { parent: Schema.String }, invalidates: () => [WorkspaceTag],
}) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => (thread) => chat.markThreadRead(thread)))
}

/** Saves the draft once the reader pauses; a newer keystroke cancels the wait. */
export class SaveDraft extends Command.Service<SaveDraft>()("team-chat/SaveDraft", {
	args: { conversation: Schema.String, text: Schema.String }, mode: "switch", invalidates: () => [WorkspaceTag],
}) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => (draft) => Effect.andThen(Effect.sleep(Duration.millis(400)), chat.saveDraft(draft))))
}

export class SetNotify extends Command.Service<SetNotify>()("team-chat/SetNotify", {
	args: { conversation: Schema.String, level: NotifyLevel }, invalidates: () => [MessagesTag],
}) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => (notify) => chat.setNotify(notify)))
}

export class SetMuted extends Command.Service<SetMuted>()("team-chat/SetMuted", {
	args: { conversation: Schema.String, muted: Schema.Boolean }, invalidates: () => [MessagesTag],
}) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => (mute) => chat.setMuted(mute)))
}

export class JoinCall extends Command.Service<JoinCall>()("team-chat/JoinCall", {
	args: { conversation: Schema.String, at: Schema.String }, invalidates: () => [WorkspaceTag, MeTag],
}) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => ({ conversation, at }) => chat.joinCall(conversation, at)))
}

export class ActOnCard extends Command.Service<ActOnCard>()("team-chat/ActOnCard", {
	args: { message: Schema.String, action: Schema.String, at: Schema.String }, invalidates: () => [MessagesTag],
}) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => (act) => chat.act(act)))
}

/** The other person in a DM types for a moment, then answers. */
export class AwaitAnswer extends Command.Service<AwaitAnswer>()("team-chat/AwaitAnswer", {
	args: { conversation: Schema.String, to: Schema.String, id: Schema.String, at: Schema.String, who: Schema.Struct({ id: Schema.String, name: Schema.String }) },
	success: ConversationPageMessage, stream: true, mode: "switch", invalidates: () => [MessagesTag],
}) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => ({ who, ...answer }) =>
		Stream.fromEffect(Effect.as(Effect.sleep(Duration.millis(700)), ConversationPageMessage.StartedTyping({ actor: { id: who.id, name: who.name, kind: "person" } }))).pipe(
			Stream.concat(Stream.fromEffect(Effect.andThen(Effect.sleep(Duration.millis(1800)), Effect.as(chat.answer(answer), ConversationPageMessage.CompletedAwaitAnswer())))),
		)))
}

// --- the page ----------------------------------------------------------------------------------------

const Pending = Schema.Struct({
	conversation: Schema.String,
	parent: Schema.NullOr(Schema.String),
	broadcast: Schema.Boolean,
	message: ChannelMessage,
	failed: Schema.NullOr(Schema.String),
})

const ConversationPageModel = Schema.Struct({
	/** how many messages to show; grows as the reader scrolls up */
	limit: Schema.Number,
	/** what the reader had read when they opened the conversation: the "New" line; undefined until it loads */
	unreadFrom: Schema.optional(Schema.NullOr(Schema.String)),
	/** the reader's posts the server doesn't have yet, or refused */
	posts: Schema.Array(Pending),
	reactions: Schema.Array(Schema.Struct({ key: Schema.String, message: Schema.String, emoji: Schema.String, on: Schema.Boolean })),
	edits: Schema.Array(Schema.Struct({ message: Schema.String, body: Schema.String })),
	deleted: Schema.Array(Schema.String),
	saved: Schema.Array(Schema.Struct({ message: Schema.String, on: Schema.Boolean })),
	notify: Schema.NullOr(NotifyLevel),
	muted: Schema.NullOr(Schema.Boolean),
	sent: Schema.Number,
	editRequest: Schema.NullOr(Schema.Struct({ message: Schema.String, request: Schema.String })),
	typing: Schema.NullOr(Schema.Struct({ id: Schema.String, name: Schema.String, kind: Schema.Literal("person") })),
	tab: ChannelTab,
	/** the composer starts over with this text (an app's card filled it in) */
	draft: Schema.NullOr(Schema.Struct({ text: Schema.String, version: Schema.Number })),
	confirmDelete: Schema.NullOr(Schema.String),
	error: Schema.NullOr(Schema.String),
})
type ConversationPageModel = typeof ConversationPageModel.Type

const ConversationPageProps = Schema.Struct({
	id: Schema.String,
	thread: Schema.NullOr(Schema.String),
	now: Schema.String,
	me: Schema.Struct({ id: Schema.String, name: Schema.String }),
	people: Schema.Array(Person),
	conversations: Schema.Array(Conversation),
	/** the conversation's call: how many are in it and whether the reader is */
	call: Schema.NullOr(Schema.Struct({ people: Schema.Number, joined: Schema.Boolean })),
})
type ConversationPageProps = typeof ConversationPageProps.Type

const styles = stylex.create({
	page: { containerType: "inline-size", display: "flex", flexDirection: "column", flexGrow: 1, minWidth: 0, minHeight: 0, backgroundColor: color.panel },
	row: { display: "flex", flexGrow: 1, minWidth: 0, minHeight: 0 },
	timeline: { display: "grid", gridTemplateRows: "minmax(0, 1fr) auto", flexGrow: 1, minWidth: 0, minHeight: 0 },
	// on a phone an open thread is the whole screen
	hiddenNarrow: { display: { default: "grid", "@container (max-width: 640px)": "none" } },
	header: { display: "block", flexShrink: 0 },
	headerHiddenNarrow: { display: { default: "block", "@container (max-width: 640px)": "none" } },
	composer: { paddingTop: space.xs, paddingBottom: { default: space.lg, "@container (max-width: 640px)": `max(${space.md}, ${safeArea.bottom})` }, paddingInline: { default: space.lg, "@container (max-width: 640px)": space.sm } },
	readOnly: { margin: 0, paddingBlock: space.lg, paddingInline: space.xl, textAlign: "center", fontSize: font.sm, color: color.muted, borderTopWidth: 1, borderTopStyle: "solid", borderTopColor: color.line },
	error: { margin: 0, paddingInline: space.lg, paddingBlockEnd: space.xs, color: color.danger, fontSize: font.sm },
	loading: { padding: space.xl },
	panel: { overflowY: "auto", overscrollBehavior: "contain", minHeight: 0, flexGrow: 1, padding: space.xl },
	panelEmpty: { margin: 0, color: color.muted, fontSize: font.sm },
	files: { display: "grid", gap: space.lg },
	fileGroup: { display: "grid", gap: space.sm },
	fileMeta: { margin: 0, fontSize: font.xs, color: color.faint },
})

const PageAgent = Agent.contract({
	component: "ConversationPage",
	message: ConversationPageMessage,
	id: () => "team-chat-conversation",
	label: (_model: ConversationPageModel, props: ConversationPageProps) => props.id,
	snapshot: {
		schema: Schema.Struct({ conversation: Schema.String, thread: Schema.NullOr(Schema.String), tab: Schema.String }),
		from: (model, props) => ({ conversation: props.id, thread: props.thread, tab: model.tab }),
	},
	actions: {
		RequestedPost: { description: "Post a message in this conversation as the reader" },
		RequestedOpenThreadChannel: { description: "Open a message's thread, by the message id", consequential: false },
	},
})

type Queries = { readonly detail: AsyncResult.AsyncResult<ConversationDetail, unknown> }
type Step = { readonly model: ConversationPageModel; readonly props: ConversationPageProps; readonly queries: Queries }

/** Where the "New" line goes in `detail` as loaded: after what the reader last read, if others wrote since; null if not. */
const unreadLineOf = (detail: ConversationDetail, me: string) => {
	const last = detail.messages.at(-1)
	return last !== undefined && last.id !== detail.lastRead && last.actor.id !== me ? detail.lastRead : null
}

const routeTo = (route: TeamChatRoute) => Router.push(TeamChatRoute, route).pipe(Command.asNoop)
const isDm = (c: Conversation | undefined) => c !== undefined && (c.kind === "dm" || c.kind === "group")
const replierFor = (id: string) => ({ "dm-ben": { id: "ben", name: "Ben Okafor" }, "dm-mira": { id: "mira", name: "Mira Patel" }, "group-review": { id: "dana", name: "Dana Ruiz" } } as Record<string, { id: string; name: string } | undefined>)[id]

/** Posts the reader's message (or thread reply): it shows at once, and settles when the server has it. */
const post = ($: Step, text: string, options: { readonly parent: string | null; readonly broadcast: boolean; readonly files: ReadonlyArray<ComposerFile> }) => {
	const body = text.trim()
	if ((body === "" && options.files.length === 0) || !AsyncResult.isSuccess($.queries.detail)) return undefined
	const detail = $.queries.detail.value
	const id = `${detail.conversation.id}-${detail.next}-${$.model.sent}`
	const files = options.files.map(({ id: fileId, name, size, type }) => ({ id: fileId, name, size, type }))
	const message: ChannelMessage = {
		id, actor: { id: $.props.me.id, name: $.props.me.name, kind: "person" }, at: $.props.now, body,
		...(files.length === 0 ? {} : { attachments: files }),
	}
	const who = options.parent === null && isDm(detail.conversation) ? replierFor(detail.conversation.id) : undefined
	return {
		model: {
			...$.model,
			sent: $.model.sent + 2,
			error: null,
			posts: [...$.model.posts, { conversation: detail.conversation.id, parent: options.parent, broadcast: options.broadcast, message, failed: null }],
		},
		commands: [
			// the stored list has the message by the time the pending copy goes, so it never blinks out
			PostMessage.make({ conversation: detail.conversation.id, id, body, at: $.props.now, ...(options.parent === null ? {} : { parent: options.parent, broadcast: options.broadcast }), ...(files.length === 0 ? {} : { files }) }).pipe(Command.afterRefetch("3 seconds")),
			...(who === undefined ? [] : [AwaitAnswer.make({ conversation: detail.conversation.id, to: body, id: `${detail.conversation.id}-${detail.next}-${$.model.sent + 1}`, at: $.props.now, who })]),
		],
	}
}

export const ConversationPageNoDeps = Html.component({
	name: "ConversationPage",
	props: ConversationPageProps,
	model: ConversationPageModel,
	message: ConversationPageMessage,
	queries: {
		detail: {
			query: GetConversation,
			args: ({ props, model }) => ({ id: props.id, limit: model.limit }),
		},
		thread: { query: GetThread, args: ({ props }) => (props.thread === null ? undefined : { conversation: props.id, parent: props.thread }) },
	},
	restore: (model) => ({ ...model, typing: null, confirmDelete: null, error: null }),
}).make({
	init: () => ({
		limit: PAGE, posts: [], reactions: [], edits: [], deleted: [], saved: [], notify: null, muted: null, sent: 0, editRequest: null,
		typing: null, tab: "messages" as const, draft: null, confirmDelete: null, error: null,
	}),
	subscriptions: ($) => {
		// each time the newest message changes (on load, hydrated or fetched, and as messages arrive)
		const detail = AsyncResult.isSuccess($.queries.detail) ? $.queries.detail.value : undefined
		const newest = detail === undefined ? undefined : `${detail.conversation.id}:${detail.messages.at(-1)?.id ?? ""}:${detail.lastRead ?? ""}`
		return [
			newest !== undefined && Subscription.make("team-chat-loaded", newest, () => Stream.make(ConversationPageMessage.LoadedConversation())),
			PageAgent($),
			// Escape marks the conversation read: the "New" line goes
			$.props.thread === null && $.model.unreadFrom !== undefined && $.model.unreadFrom !== null &&
				HtmlSubscription.onDocument("keydown", ({ key, defaultPrevented, modal, composing, editable }) =>
					key === "Escape" && !defaultPrevented && !modal && !composing && !editable ? ConversationPageMessage.PressedEscape() : undefined),
		]
	},
	update: {
		LoadedConversation: ($) => {
			if (!AsyncResult.isSuccess($.queries.detail)) return $.model
			const detail = $.queries.detail.value
			const last = detail.messages.at(-1)
			const unread = last !== undefined && last.id !== detail.lastRead && last.actor.id !== $.props.me.id
			const read = unread ? [MarkRead.make({ conversation: detail.conversation.id, message: last.id })] : []
			// the "New" line is where the reader was when they opened the conversation; it stays while they read
			return $.model.unreadFrom === undefined
				? $.evolve({ unreadFrom: unreadLineOf(detail, $.props.me.id) }).run(...read)
				: read.length > 0 ? $.run(...read) : $.model
		},
		PressedEscape: ($) => $.evolve({ unreadFrom: null }),
		RequestedOlderChannel: ($) =>
			AsyncResult.isSuccess($.queries.detail) && $.queries.detail.value.more ? $.evolve({ limit: (n) => n + PAGE }) : $.model,
		SentComposer: ($, { text, files }) => {
			const next = post($, text, { parent: null, broadcast: false, files })
			return next === undefined ? $.model : $.set(next.model).run(...next.commands)
		},
		RequestedPost: ($, { text }) => {
			const next = post($, text, { parent: null, broadcast: false, files: [] })
			return next === undefined ? $.model : $.set(next.model).run(...next.commands)
		},
		SentReplyComposer: ($, { text, broadcast }) => {
			if ($.props.thread === null) return $.model
			const next = post($, text, { parent: $.props.thread, broadcast, files: [] })
			return next === undefined ? $.model : $.set(next.model).run(...next.commands)
		},
		SucceededPostMessage: ($, { id }) => $.evolve({ posts: (all) => all.filter((p) => p.message.id !== id) }),
		FailedPostMessage: ($, { id, reason }) => $.evolve({ posts: (all) => all.map((p) => (p.message.id === id ? { ...p, failed: reason } : p)) }),
		RequestedRetryChannel: ($, { message }) => {
			const failed = $.model.posts.find((p) => p.message.id === message && p.failed !== null)
			if (failed === undefined) return $.model
			return $.evolve({ posts: (all) => all.map((p) => (p.message.id === message ? { ...p, failed: null } : p)) })
				.run(PostMessage.make({
					conversation: failed.conversation, id: message, body: failed.message.body, at: failed.message.at,
					...(failed.parent === null ? {} : { parent: failed.parent, broadcast: failed.broadcast }),
				}).pipe(Command.afterRefetch("3 seconds")))
		},
		DraftedComposer: ($, { text }) => $.run(SaveDraft.make({ conversation: $.props.id, text })),
		RequestedEditLastComposer: ($) => {
			if (!AsyncResult.isSuccess($.queries.detail)) return $.model
			// a message still sending counts: the Channel opens it once it's stored
			const sending = $.model.posts.filter((p) => p.conversation === $.props.id && p.parent === null && p.failed === null).map((p) => p.message)
			const last = [...$.queries.detail.value.messages, ...sending].reverse().find((m) => m.actor.id === $.props.me.id && m.deleted !== true && m.card === undefined)
			return last === undefined ? $.model : $.evolve({ editRequest: { message: last.id, request: `${last.id}:${$.model.sent}` }, sent: (n) => n + 1 })
		},
		RequestedEditChannel: ($, { message, body }) =>
			$.evolve({ edits: (all) => [...all.filter((e) => e.message !== message), { message, body }], editRequest: null })
				.run(EditMessage.make({ id: message, body })),
		FailedEditMessage: ($, { message, reason }) => $.evolve({ edits: (all) => all.filter((e) => e.message !== message), error: reason }),
		RequestedDeleteChannel: ($, { message }) => {
			// a message that never reached the server just goes
			if ($.model.posts.some((p) => p.message.id === message && p.failed !== null)) return $.evolve({ posts: (all) => all.filter((p) => p.message.id !== message) })
			return $.evolve({ confirmDelete: message })
		},
		ClickedConfirmDelete: ($) => {
			const message = $.model.confirmDelete
			return message === null ? $.model : $.evolve({ confirmDelete: null, deleted: (all) => [...all, message] }).run(DeleteMessage.make({ id: message }))
		},
		ClosedDeleteDialog: ($) => $.evolve({ confirmDelete: null }),
		SettledWrite: ($, { id }) => {
			if (id.startsWith("edit:")) return $.evolve({ edits: (all) => all.filter((e) => e.message !== id.slice(5)) })
			if (id.startsWith("save:")) return $.evolve({ saved: (all) => all.filter((s) => s.message !== id.slice(5)) })
			if (id.startsWith("delete:")) return $.model
			return $.evolve({ reactions: (all) => all.filter((r) => r.key !== id) })
		},
		RequestedReactionChannel: ($, { message, emoji, on }) => {
			const key = `react:${message}:${emoji}:${$.model.sent}`
			return $.evolve({ reactions: (all) => [...all, { key, message, emoji, on }], sent: (n) => n + 1 }).run(ReactToMessage.make({ message, emoji, on, key }))
		},
		RequestedSaveChannel: ($, { message, on }) =>
			$.evolve({ saved: (all) => [...all.filter((s) => s.message !== message), { message, on }] }).run(SaveMessage.make({ message, on })),
		RequestedMarkUnreadChannel: ($, { message }) => {
			if (!AsyncResult.isSuccess($.queries.detail)) return $.model
			const list = $.queries.detail.value.messages
			const at = list.findIndex((m) => m.id === message)
			return $.evolve({ unreadFrom: at <= 0 ? null : list[at - 1]!.id }).run(MarkUnread.make({ conversation: $.props.id, message }))
		},
		RequestedActionChannel: ($, { message, action }) => {
			if (action === "join-call") return $.run(JoinCall.make({ conversation: $.props.id, at: $.props.now }))
			if (action === "answer-standup") {
				return $.evolve({ draft: { text: "Done: \nNext: \nBlocked by: nothing", version: ($.model.draft?.version ?? 0) + 1 } })
			}
			return $.run(ActOnCard.make({ message, action, at: $.props.now }))
		},
		RequestedOpenThreadChannel: ($, { message }) =>
			$.run(routeTo(TeamChatRoute.Thread({ params: { id: $.props.id, thread: message } })), MarkThreadRead.make({ parent: message })),
		RequestedCloseThreadPane: ($) => $.run(routeTo(TeamChatRoute.Conversation({ params: { id: $.props.id } }))),
		RequestedTabHeader: ($, { tab }) => $.evolve({ tab }),
		RequestedCallHeader: ($) => $.props.call?.joined === true ? $.model : $.run(JoinCall.make({ conversation: $.props.id, at: $.props.now })),
		ClickedCallPerson: ($) => $.run(JoinCall.make({ conversation: $.props.id, at: $.props.now })),
		RequestedNotifyHeader: ($, { level }) => $.evolve({ notify: level }).run(SetNotify.make({ conversation: $.props.id, level })),
		RequestedMuteHeader: ($, { muted }) => $.evolve({ muted }).run(SetMuted.make({ conversation: $.props.id, muted })),
		StartedTyping: ($, { actor }) => $.evolve({ typing: actor }),
		CompletedAwaitAnswer: ($) => $.evolve({ typing: null }),
	},
	view: (h, model) => {
		const props = h.props
		const { people, conversations } = props
		const result = h.queries.detail
		const summary = conversations.find((c) => c.id === props.id)
		if (AsyncResult.isFailure(result)) {
			return h.div.attrs(sx(styles.page)).children(Empty(h, {
				heading: "h2", title: "This conversation doesn’t exist", hint: "It may have been archived, or you were removed from it.",
				actions: [h.a.attrs({ href: homeHref }).children("Back to your conversations")],
			}))
		}
		const detail = AsyncResult.getOrElse(result, () => undefined)
		// drawn with the first messages, before the page keeps it: no render without it
		const unreadFrom = model.unreadFrom !== undefined ? model.unreadFrom : detail === undefined ? null : unreadLineOf(detail, props.me.id)
		const conversation = detail?.conversation ?? summary
		const channelLike = conversation === undefined || conversation.kind === "public" || conversation.kind === "private"
		const label = conversation === undefined ? props.id : channelLike ? `#${conversation.name}` : conversation.name
		const stored = detail?.messages ?? []
		const has = new Set(stored.map((m) => m.id))
		const edit = new Map(model.edits.map((e) => [e.message, e.body]))
		const save = new Map(model.saved.map((s) => [s.message, s.on]))
		const apply = (m: ChannelMessage): ChannelMessage => {
			const mine = model.reactions.filter((r) => r.message === m.id)
			const body = edit.get(m.id)
			const saved = save.get(m.id)
			const deleted = model.deleted.includes(m.id)
			return {
				...m,
				...(mine.length === 0 ? {} : { reactions: mine.reduce((all, r) => toggleReaction(all, r.emoji, r.on, props.me.name), m.reactions ?? []) }),
				...(body === undefined ? {} : { body, edited: true }),
				...(saved === undefined ? {} : { saved }),
				...(deleted ? { deleted: true, body: "" } : {}),
			}
		}
		const pendingOf = (p: typeof model.posts[number]): ChannelMessage => ({ ...p.message, delivery: p.failed === null ? "pending" : "failed" })
		const messages: ReadonlyArray<ChannelMessage> = [
			...stored,
			...model.posts.filter((p) => p.conversation === props.id && p.parent === null && !has.has(p.message.id)).map(pendingOf),
		].filter((m) => !(model.deleted.includes(m.id) && (m.replies?.count ?? 0) === 0)).map(apply)
		const failure = model.posts.find((p) => p.conversation === props.id && p.failed !== null)
		const threadResult = h.queries.thread
		const parent = props.thread === null ? undefined : messages.find((m) => m.id === props.thread) ?? (AsyncResult.isSuccess(threadResult) ? threadResult.value.parent : undefined)
		const replies = AsyncResult.isSuccess(threadResult) ? threadResult.value.replies : []
		const threadMessages: ReadonlyArray<ChannelMessage> = parent === undefined ? [] : [
			parent,
			...replies,
			...model.posts.filter((p) => p.parent === parent.id && !replies.some((r) => r.id === p.message.id)).map(pendingOf),
		].map(apply)
		const notify = model.notify ?? detail?.notify ?? "all"
		const muted = model.muted ?? detail?.muted ?? false
		const membersOf = (conversation?.members ?? []).flatMap((id) => people.filter((p) => p.id === id))
		const dmWith = conversation !== undefined && conversation.kind === "dm" ? membersOf.find((p) => p.id !== props.me.id) : undefined
		const back = conversation !== undefined && isDm(conversation) ? dmsHref : homeHref
		const channelEvents = {
			RequestedReaction: ({ message, emoji, on }: { readonly message: string; readonly emoji: string; readonly on: boolean }) => ConversationPageMessage.RequestedReactionChannel({ message, emoji, on }),
			RequestedOpenThread: ({ message }: { readonly message: string }) => ConversationPageMessage.RequestedOpenThreadChannel({ message }),
			RequestedDismiss: () => undefined,
			RequestedAction: ({ message, action }: { readonly message: string; readonly action: string }) => ConversationPageMessage.RequestedActionChannel({ message, action }),
			RequestedEdit: ({ message, body }: { readonly message: string; readonly body: string }) => ConversationPageMessage.RequestedEditChannel({ message, body }),
			RequestedSave: ({ message, on }: { readonly message: string; readonly on: boolean }) => ConversationPageMessage.RequestedSaveChannel({ message, on }),
			RequestedDelete: ({ message }: { readonly message: string }) => ConversationPageMessage.RequestedDeleteChannel({ message }),
			RequestedRetry: ({ message }: { readonly message: string }) => ConversationPageMessage.RequestedRetryChannel({ message }),
			RequestedMarkUnread: ({ message }: { readonly message: string }) => ConversationPageMessage.RequestedMarkUnreadChannel({ message }),
		}
		const profile = (actor: Actor) => {
			const person = people.find((p) => p.id === actor.id)
			const dm = conversations.find((c) => c.kind === "dm" && c.members.includes(actor.id) && c.members.includes(props.me.id))
			return ProfileCard(h, {
				person: { id: actor.id, name: actor.name, title: person?.title, agent: actor.kind !== "person" },
				presence: person?.presence,
				status: person?.status,
				timeZone: person?.timeZone,
				now: props.now,
				message: actor.id === props.me.id || dm === undefined ? undefined : conversationHref(dm.id),
				call: actor.kind !== "person" || actor.id === props.me.id ? undefined : (button) => button.on("click", ConversationPageMessage.ClickedCallPerson()),
			})
		}
		const files = messages.flatMap((m) => (m.attachments ?? []).length === 0 ? [] : [m])
		const pins = messages.filter((m) => m.pinned === true)
		const readOnly = conversation?.readOnly === true
		const typing = model.typing === null ? [] : [model.typing]
		return h.div.attrs(sx(styles.page)).children(
			// on a phone an open thread is a screen of its own, without the conversation's header
			h.div.attrs(sx(styles.header, props.thread !== null && styles.headerHiddenNarrow)).children(
			ChannelHeader(h, {
				props: {
					name: conversation?.name ?? props.id,
					kind: conversation?.kind ?? "public",
					id: dmWith?.id ?? props.id,
					...(conversation?.topic === undefined ? {} : { topic: conversation.topic }),
					...(dmWith === undefined ? {} : { presence: dmWith.presence, ...(dmWith.status === undefined ? {} : { status: dmWith.status.emoji }) }),
					members: { total: conversation?.memberCount ?? 0, faces: membersOf.slice(0, 3).map((p) => ({ id: p.id, name: p.name, kind: p.kind })) },
					call: props.call,
					notify,
					muted,
					tab: model.tab,
					files: files.length,
					pins: pins.length,
					back,
					agentId: "team-chat-header",
				},
				onEmit: {
					RequestedTab: ({ tab }) => ConversationPageMessage.RequestedTabHeader({ tab }),
					RequestedCall: () => ConversationPageMessage.RequestedCallHeader(),
					RequestedMembers: () => undefined,
					RequestedNotify: ({ level }) => ConversationPageMessage.RequestedNotifyHeader({ level }),
					RequestedMute: ({ muted }) => ConversationPageMessage.RequestedMuteHeader({ muted }),
					RequestedCopyLink: () => undefined,
				},
			})),
			detail === undefined
				? h.div.attrs(sx(styles.loading)).children(Skeleton(h, { label: `Loading ${label}`, shape: "rows", count: 6 }))
				: model.tab === "files"
				? h.div.attrs(sx(styles.panel)).children(files.length === 0
					? h.p.attrs(sx(styles.panelEmpty)).children("No files yet. Files people share here show up in this list.")
					: h.div.attrs(sx(styles.files)).children(...[...files].reverse().map((m) => h.div.key(m.id).attrs(sx(styles.fileGroup)).children(
						h.p.attrs(sx(styles.fileMeta)).children(`${m.actor.name} · ${new Date(m.at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`),
						AttachmentCards(h, m.attachments ?? []),
					))))
				: h.div.attrs(sx(styles.row)).children(
					h.div.attrs(sx(styles.timeline, props.thread !== null && styles.hiddenNarrow)).children(
						Channel(h, {
							key: `${props.id}:${model.tab}`,
							props: {
								label,
								agentId: `team-chat-channel:${props.id}`,
								messages: model.tab === "pins" ? pins : messages,
								me: props.me.id,
								now: props.now,
								typing,
								can: ["react", "reply", "edit", "delete", "save"],
								...(unreadFrom === null || model.tab === "pins" ? {} : { lastRead: unreadFrom }),
								...(model.editRequest === null ? {} : { editRequest: model.editRequest }),
								...(channelLike && conversation !== undefined ? { start: `This is the very beginning of #${conversation.name}. ${conversation.topic ?? ""}`.trim() } : { start: `This is the beginning of your conversation with ${label}.` }),
							},
							onEmit: channelEvents,
							older: { more: model.tab === "messages" && detail.more, request: ConversationPageMessage.RequestedOlderChannel() },
							profile,
							empty: model.tab === "pins" ? "Nothing pinned yet." : "No messages yet. Say hello.",
						}),
						readOnly
							? h.p.attrs(sx(styles.readOnly)).children("Only admins can post in #announcements. Reply in a thread instead.")
							: h.div.attrs(sx(styles.composer)).children(
								failure !== undefined && h.p.attrs({ role: "alert", ...sx(styles.error) }).children(failure.failed),
								model.error !== null && h.p.attrs({ role: "alert", ...sx(styles.error) }).children(model.error),
								Composer(h, {
									key: `composer:${props.id}:${model.draft?.version ?? 0}`,
									props: {
										label: `Message ${label}`,
										agentId: `team-chat-composer:${props.id}`,
										placeholder: `Message ${label}`,
										mentionables: people.filter((p) => p.id !== props.me.id).map((p) => ({ id: p.id, name: p.name, kind: p.kind })),
										channels: conversations.filter((c) => c.kind === "public" || c.kind === "private").map((c) => ({ id: c.id, name: c.name })),
										emoji: true,
										editLast: true,
										attachments: true,
										initialDraft: model.draft?.text ?? detail.draft,
									},
									onEmit: {
										Sent: ({ text, files }) => ConversationPageMessage.SentComposer({ text, files: files ?? [] }),
										Attached: () => undefined,
										RequestedStop: () => undefined,
										RequestedEditLast: () => ConversationPageMessage.RequestedEditLastComposer(),
										Drafted: ({ text }) => ConversationPageMessage.DraftedComposer({ text }),
									},
								}),
							),
					),
					ThreadPane(h, {
						props: { open: props.thread !== null, title: "Thread", subtitle: label, compactAs: "screen", breakpoint: 640 },
						onEmit: { RequestedClose: () => ConversationPageMessage.RequestedCloseThreadPane() },
						slots: {
							content: parent === undefined
								? props.thread === null ? null : Skeleton(h, { label: "Loading the thread", shape: "rows", count: 3 })
								: Channel(h, {
									key: `thread:${parent.id}`,
									props: { label: "Thread", agentId: `team-chat-thread:${parent.id}`, messages: threadMessages, me: props.me.id, now: props.now, thread: true, can: ["react", "edit", "delete", "save"] },
									onEmit: channelEvents,
									profile,
								}),
							composer: props.thread !== null && Composer(h, {
								key: `reply:${props.thread}`,
								props: {
									label: "Reply in thread",
									agentId: `team-chat-reply:${props.thread}`,
									placeholder: "Reply…",
									mentionables: people.filter((p) => p.id !== props.me.id).map((p) => ({ id: p.id, name: p.name, kind: p.kind })),
									emoji: true,
									hints: false,
									...(channelLike && !readOnly ? { broadcast: `Also send to ${label}` } : {}),
								},
								onEmit: {
									Sent: ({ text, broadcast }) => ConversationPageMessage.SentReplyComposer({ text, broadcast: broadcast === true }),
									Attached: () => undefined,
									RequestedStop: () => undefined,
									RequestedEditLast: () => undefined,
									Drafted: () => undefined,
								},
							}),
						},
					}),
				),
			Dialog(h, {
				key: "delete",
				open: model.confirmDelete !== null,
				label: "Delete message",
				alert: true,
				size: "sm",
				onClose: ConversationPageMessage.ClosedDeleteDialog(),
				children: [
					DialogHeader(h, { title: "Delete this message?", description: "It’s removed for everyone. This can’t be undone." }),
					DialogBody(h, []),
					DialogFooter(h, [
						Button(h, { emphasis: "outline" }).on("click", ConversationPageMessage.ClosedDeleteDialog()).children("Cancel"),
						Button(h, { tone: "danger" }).on("click", ConversationPageMessage.ClickedConfirmDelete()).children("Delete"),
					]),
				],
			}),
		)
	},
})

export const ConversationPage = ConversationPageNoDeps.pipe(Component.provide(
	Layer.mergeAll(
		GetConversation.layer, GetThread.layer, PostMessage.layer, EditMessage.layer, DeleteMessage.layer, ReactToMessage.layer, SaveMessage.layer,
		MarkRead.layer, MarkUnread.layer, MarkThreadRead.layer, SaveDraft.layer, SetNotify.layer, SetMuted.layer, JoinCall.layer, ActOnCard.layer, AwaitAnswer.layer,
	).pipe(Layer.provide(ChatLive)),
))

