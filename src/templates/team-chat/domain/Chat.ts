import { Query } from "@effect/ui"
import { Schema } from "effect"
import { Actor } from "../../../domain/Actor.ts"
import { ActivityItem } from "../../../kit/ActivityInbox.ts"
import { CallParticipant } from "../../../kit/Call.ts"
import { ChannelMessage } from "../../../kit/Channel.ts"
import { NotifyLevel } from "../../../kit/ChannelHeader.ts"
import { ConversationKind, Presence, SidebarSection } from "../../../kit/ChannelSidebar.ts"
import { UserStatus } from "../../../kit/Presence.ts"
import { SearchResult } from "../../../kit/Search.ts"

// The team chat's nouns: a workspace's people and conversations (channels, DMs, group DMs and apps),
// their messages and threads, what each person has read, the reader's status and notification
// settings, calls, and the activity aimed at the reader.

/** Someone in the workspace: a person, or an app that posts (a CI bot, the standup bot). */
export const Person = Schema.Struct({
	...Actor.fields,
	title: Schema.optional(Schema.String),
	/** IANA time zone: their local time on their card */
	timeZone: Schema.optional(Schema.String),
	presence: Presence,
	status: Schema.optional(UserStatus),
})
export type Person = typeof Person.Type

export const Conversation = Schema.Struct({
	id: Schema.String,
	/** a channel's name without "#", or the people's names */
	name: Schema.String,
	kind: ConversationKind,
	topic: Schema.optional(Schema.String),
	/** only admins post: #announcements */
	readOnly: Schema.optional(Schema.Boolean),
	/** everyone in it, by person id; the workspace's whole count for #general */
	members: Schema.Array(Schema.String),
	memberCount: Schema.Number,
})
export type Conversation = typeof Conversation.Type

/** A call going on in a conversation. */
export const CallState = Schema.Struct({
	conversation: Schema.String,
	startedAt: Schema.String,
	participants: Schema.Array(CallParticipant),
})
export type CallState = typeof CallState.Type

/** What the sidebar, the rail and the switcher show. */
export const Workspace = Schema.Struct({
	name: Schema.String,
	sections: Schema.Array(SidebarSection),
	unreadsOnly: Schema.Boolean,
	conversations: Schema.Array(Conversation),
	people: Schema.Array(Person),
	/** unread DMs and unread activity: the rail's numbers */
	dms: Schema.Number,
	activity: Schema.Number,
	call: Schema.NullOr(CallState),
})
export type Workspace = typeof Workspace.Type

/** A conversation as its page shows it: the newest `limit` messages and what the reader last read. */
export const ConversationDetail = Schema.Struct({
	conversation: Conversation,
	messages: Schema.Array(ChannelMessage),
	/** older messages than these exist */
	more: Schema.Boolean,
	/** the last message the reader read, or null for all of them */
	lastRead: Schema.NullOr(Schema.String),
	notify: NotifyLevel,
	muted: Schema.Boolean,
	draft: Schema.String,
	/** the next number for a message's id */
	next: Schema.Number,
})
export type ConversationDetail = typeof ConversationDetail.Type

export const ThreadDetail = Schema.Struct({ parent: ChannelMessage, replies: Schema.Array(ChannelMessage) })
export type ThreadDetail = typeof ThreadDetail.Type

/** The reader: their status, whether they're away, and until when notifications are paused. */
export const Me = Schema.Struct({
	person: Person,
	away: Schema.Boolean,
	pausedUntil: Schema.NullOr(Schema.String),
})
export type Me = typeof Me.Type

export const Activity = Schema.Struct({ items: Schema.Array(ActivityItem) })
export type Activity = typeof Activity.Type

export const SearchResults = Schema.Struct({ results: Schema.Array(SearchResult), total: Schema.Number })
export type SearchResults = typeof SearchResults.Type

/** A post: to a conversation, or to a thread (`parent`), under the id the page chose. */
export const Post = Schema.Struct({
	conversation: Schema.String,
	id: Schema.String,
	body: Schema.String,
	at: Schema.String,
	parent: Schema.optional(Schema.String),
	/** a thread reply sent to the channel too */
	broadcast: Schema.optional(Schema.Boolean),
	files: Schema.optional(Schema.Array(Schema.Struct({ id: Schema.String, name: Schema.String, size: Schema.Number, type: Schema.String }))),
})
export type Post = typeof Post.Type

export class ConversationNotFound extends Schema.TaggedError<ConversationNotFound>()("ConversationNotFound", { id: Schema.String }) {}

/** The backend refused: `reason` is the sentence to show. */
export class ChatRefused extends Schema.TaggedError<ChatRefused>()("ChatRefused", { reason: Schema.String }) {}

export const WorkspaceTag = Query.Tag("team-chat/workspace")
export const MessagesTag = Query.Tag("team-chat/messages")
export const MeTag = Query.Tag("team-chat/me")
export const ActivityTag = Query.Tag("team-chat/activity")

/** "@Maya Chen" anywhere in a message, as the composer writes it. */
export const mentions = (body: string, person: Pick<Person, "name">) => body.includes(`@${person.name}`)

/** The first link in a text, or undefined. */
export const firstLink = (body: string) => /https?:\/\/[^\s<>()]+/u.exec(body)?.[0]
