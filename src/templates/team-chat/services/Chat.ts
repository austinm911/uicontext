import { Context, Effect, Layer } from "effect"
import type { Actor } from "../../../domain/Actor.ts"
import type { ActivityItem } from "../../../kit/ActivityInbox.ts"
import type { ChannelMessage } from "../../../kit/Channel.ts"
import type { NotifyLevel } from "../../../kit/ChannelHeader.ts"
import type { SidebarRow, SidebarSection } from "../../../kit/ChannelSidebar.ts"
import type { UserStatus } from "../../../kit/Presence.ts"
import { type Reaction, toggleReaction } from "../../../kit/Reactions.ts"
import { parseSearchQuery, type SearchResult } from "../../../kit/Search.ts"
import { fresh } from "../../shared/clock.ts"
import { roundTrip } from "../../shared/sample.ts"
import {
	type Activity, type CallState, ChatRefused, type Conversation, type ConversationDetail, ConversationNotFound, firstLink, type Me, mentions,
	type Person, type Post, type SearchResults, type ThreadDetail, type Workspace,
} from "../domain/Chat.ts"
import * as seed from "./seed.ts"

// Every read and write the team chat makes goes through this service: the workspace's conversations,
// their messages and threads, read state, the reader's status and settings, calls, search and
// activity. Queries and Commands capture it; no page or component names it. To use your backend (a
// chat server, a sync engine), implement `Chat` and point `ChatLive` at your Layer.
//
// The sample keeps everything in memory and the reader's own state (what they've read, drafts,
// sections, notifications, status) in the browser's storage, so a reload keeps it. A post made while
// the browser is offline fails, as it would against a server.

/** Which sample the in-memory service starts from; tests provide `Layer.succeed(ChatFixture, "worst")`. */
export const ChatFixture: Context.Reference<"sample" | "worst"> = Context.Reference<"sample" | "worst">("team-chat/ChatFixture", {
	defaultValue: () => "sample",
})

export class Chat extends Context.Service<Chat, {
	readonly workspace: Effect.Effect<Workspace>
	/** the newest `limit` messages of a conversation */
	readonly conversation: (id: string, limit: number) => Effect.Effect<ConversationDetail, ConversationNotFound>
	readonly thread: (conversation: string, parent: string) => Effect.Effect<ThreadDetail, ConversationNotFound>
	readonly post: (post: Post) => Effect.Effect<void, ChatRefused>
	readonly edit: (edit: { readonly id: string; readonly body: string }) => Effect.Effect<void, ChatRefused>
	readonly remove: (id: string) => Effect.Effect<void>
	readonly react: (reaction: { readonly message: string; readonly emoji: string; readonly on: boolean }) => Effect.Effect<void>
	readonly save: (save: { readonly message: string; readonly on: boolean }) => Effect.Effect<void>
	/** the reader read up to `message`; null marks the whole conversation read */
	readonly markRead: (read: { readonly conversation: string; readonly message: string | null }) => Effect.Effect<void>
	/** the reader wants to come back to `message`: everything from it on is unread again */
	readonly markUnread: (unread: { readonly conversation: string; readonly message: string }) => Effect.Effect<void>
	readonly markThreadRead: (thread: { readonly parent: string }) => Effect.Effect<void>
	readonly setNotify: (notify: { readonly conversation: string; readonly level: NotifyLevel }) => Effect.Effect<void>
	readonly setMuted: (mute: { readonly conversation: string; readonly muted: boolean }) => Effect.Effect<void>
	readonly moveRow: (move: { readonly row: string; readonly section: string; readonly index: number }) => Effect.Effect<void>
	readonly toggleSection: (toggle: { readonly section: string; readonly collapsed: boolean }) => Effect.Effect<void>
	readonly setUnreadsOnly: (on: boolean) => Effect.Effect<void>
	readonly saveDraft: (draft: { readonly conversation: string; readonly text: string }) => Effect.Effect<void>
	readonly me: Effect.Effect<Me>
	readonly setStatus: (status: UserStatus | null) => Effect.Effect<void>
	readonly setAway: (away: boolean) => Effect.Effect<void>
	readonly pause: (until: string | null) => Effect.Effect<void>
	readonly activity: Effect.Effect<Activity>
	readonly markActivityRead: (ids: ReadonlyArray<string>) => Effect.Effect<void>
	readonly search: (query: string) => Effect.Effect<SearchResults>
	readonly joinCall: (conversation: string, at: string) => Effect.Effect<void>
	readonly leaveCall: Effect.Effect<void>
	/** a button on an app's card: retry a deploy, vote in a poll */
	readonly act: (action: { readonly message: string; readonly action: string; readonly at: string }) => Effect.Effect<void>
	/** the other person in a DM answers the reader, as the sample's stand-in for a real person */
	readonly answer: (answer: { readonly conversation: string; readonly to: string; readonly id: string; readonly at: string }) => Effect.Effect<boolean>
}>()("team-chat/Chat") {
	/**
	 * Northwind Labs, in memory, with a short delay on every call. `ChatFixture`, or in development
	 * `?fixture=worst` in the URL of a page the browser renders, loads the worst case instead: long names, 1,284 members, emoji-only messages and a
	 * 1,000-message channel, to check every screen holds up.
	 */
	static readonly sample = Layer.effect(Chat, Effect.map(Effect.service(ChatFixture), (fixture) =>
		fixture === "worst" || wantsWorstCase() ? make(worstState(), false) : make(seedState(), true)))
}

const wantsWorstCase = () =>
	import.meta.env.DEV && typeof location !== "undefined" && new URLSearchParams(location.search).get("fixture") === "worst"

/** The implementation the app runs. Swap in your backend's Layer here. */
export const ChatLive = Chat.sample

// --- state -----------------------------------------------------------------------------------------

interface Section {
	readonly id: string
	readonly label: string
	readonly collapsed: boolean
	readonly rows: ReadonlyArray<string>
}

interface State {
	readonly name: string
	readonly people: ReadonlyArray<Person>
	readonly conversations: ReadonlyArray<Conversation>
	readonly messages: Readonly<Record<string, ReadonlyArray<ChannelMessage>>>
	readonly threads: Readonly<Record<string, ReadonlyArray<ChannelMessage>>>
	readonly lastRead: Readonly<Record<string, string | null>>
	readonly threadRead: Readonly<Record<string, string>>
	readonly drafts: Readonly<Record<string, string>>
	readonly sections: ReadonlyArray<Section>
	readonly unreadsOnly: boolean
	readonly notify: Readonly<Record<string, NotifyLevel>>
	readonly muted: ReadonlyArray<string>
	readonly saved: ReadonlyArray<string>
	readonly status: UserStatus | null
	readonly away: boolean
	readonly pausedUntil: string | null
	readonly activityRead: ReadonlyArray<string>
	readonly call: CallState | null
	readonly vote: string | null
	readonly posted: number
}

type SeedMessage = (typeof seed.messages)[string][number]

const reactionsOf = (m: SeedMessage): ReadonlyArray<Reaction> =>
	Object.entries(m.reactedBy ?? {}).map(([emoji, names]) => ({ emoji, count: names.length, mine: false, names }))

const stored = ({ reactedBy: _, ...m }: SeedMessage): ChannelMessage => {
	const reactions = reactionsOf({ ...m, ...(_ === undefined ? {} : { reactedBy: _ }) })
	return reactions.length === 0 ? m : { ...m, reactions }
}

const seedState = (): State => ({
	name: seed.workspaceName,
	people: seed.people,
	conversations: seed.conversations,
	messages: Object.fromEntries(Object.entries(seed.messages).map(([k, list]) => [k, list.map(stored)])),
	threads: Object.fromEntries(Object.entries(seed.threads).map(([k, list]) => [k, list.map(stored)])),
	lastRead: seed.lastRead,
	threadRead: seed.threadRead,
	drafts: {},
	sections: seed.sections.map((s) => ({ ...s, collapsed: false })),
	unreadsOnly: false,
	notify: {},
	muted: seed.muted,
	saved: [],
	status: null,
	away: false,
	pausedUntil: null,
	activityRead: [],
	call: seed.call,
	vote: null,
	posted: 0,
})

/** The worst case: every name long, a crowd in #general, emoji-only messages and a 1,000-message channel. */
const worstState = (): State => {
	const base = seedState()
	const longName: Person = {
		id: "max", name: "Maximiliana Alexandra Featherstonehaugh-Worthington", kind: "person", title: "Principal staff engineer, platform reliability and developer experience (EMEA)",
		timeZone: "Pacific/Chatham", presence: "dnd", status: { emoji: "🧑‍💻", text: "Migrating the billing ledger to the new event store, back on Thursday at the earliest" },
	}
	const bulk = Array.from({ length: 1000 }, (_, i): ChannelMessage => {
		const who = [seed.ben, seed.dana, longName, seed.mira, seed.me][i % 5]!
		const body = i % 97 === 0 ? "🎉🎉🎉" : i % 89 === 0
			? "Logs at https://observability.northwind.dev/explore?query=service%3Abilling-ledger%20AND%20level%3Aerror&from=now-24h&to=now&refresh=30s"
			: i % 53 === 0 ? "maximiliana.alexandra.featherstonehaugh-worthington@northwind-laboratories-international.example.com"
			: `Load-test message ${i + 1}: shard ${i % 16} drained in ${(i % 9) + 1}.${i % 10}s.`
		return { id: `load-${i + 1}`, actor: { id: who.id, name: who.name, kind: "person" }, at: fresh(new Date(Date.parse("2026-11-28T00:00:00.000Z") + i * 3 * 60_000).toISOString()), body }
	})
	const loadTest: Conversation = {
		id: "load-test", name: "customer-success-escalations-enterprise-accounts-emea-and-apac", kind: "public",
		topic: "Escalations from enterprise accounts in Europe, the Middle East, Africa and Asia-Pacific that need an engineer within four business hours",
		members: base.conversations[0]!.members, memberCount: 1284,
	}
	return {
		...base,
		name: "Northwind Laboratories International Research and Development",
		people: [...base.people, longName],
		conversations: [
			...base.conversations.map((c) => c.id === "general" ? { ...c, memberCount: 1284 } : c),
			loadTest,
			{ id: "dm-max", name: longName.name, kind: "dm", members: [seed.me.id, longName.id], memberCount: 2 },
		],
		messages: {
			...base.messages,
			"load-test": bulk,
			"dm-max": Array.from({ length: 120 }, (_, i): ChannelMessage => ({ id: `dm-max-${i + 1}`, actor: { id: longName.id, name: longName.name, kind: "person" }, at: fresh(`2026-11-30T1${Math.floor(i / 60)}:${String(i % 60).padStart(2, "0")}:00.000Z`), body: i % 3 === 0 ? "👀" : "ping" })),
			random: [...(base.messages["random"] ?? []), ...["😂", "🔥🔥", "👍", "🫠🫠🫠🫠🫠🫠🫠🫠🫠🫠🫠🫠🫠🫠🫠🫠🫠🫠🫠🫠"].map((body, i): ChannelMessage => ({ id: `random-x${i}`, actor: { id: longName.id, name: longName.name, kind: "person" }, at: fresh(`2026-11-30T13:0${i}:00.000Z`), body }))],
		},
		lastRead: { ...base.lastRead, "load-test": "load-900", "dm-max": null },
		sections: base.sections.map((s) => s.id === "channels" ? { ...s, rows: [...s.rows, "load-test"] } : s.id === "dms" ? { ...s, rows: ["dm-max", ...s.rows] } : s),
	}
}

// --- what the reader keeps between visits ------------------------------------------------------------

const STORAGE_KEY = "uicontext:team-chat:v1"
type Kept = Pick<State, "lastRead" | "threadRead" | "drafts" | "sections" | "unreadsOnly" | "notify" | "muted" | "saved" | "status" | "away" | "pausedUntil" | "activityRead">

const load = (state: State): State => {
	try {
		const raw = globalThis.localStorage?.getItem(STORAGE_KEY)
		if (raw === null || raw === undefined) return state
		const kept = JSON.parse(raw) as Partial<Kept>
		// a section the sample doesn't have any more is dropped; rows keep the reader's order
		const sections = kept.sections?.filter((s) => state.sections.some((x) => x.id === s.id)) ?? state.sections
		return { ...state, ...kept, sections, lastRead: { ...state.lastRead, ...kept.lastRead } }
	} catch {
		return state
	}
}

const keep = (state: State) => {
	try {
		const kept: Kept = {
			lastRead: state.lastRead, threadRead: state.threadRead, drafts: state.drafts, sections: state.sections, unreadsOnly: state.unreadsOnly,
			notify: state.notify, muted: state.muted, saved: state.saved, status: state.status, away: state.away, pausedUntil: state.pausedUntil,
			activityRead: state.activityRead,
		}
		globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(kept))
	} catch {
		// storage can be full or blocked: the reader keeps this session's state
	}
}

// --- reading -----------------------------------------------------------------------------------------

const clip = (text: string, n: number) => (text.length > n ? `${text.slice(0, n - 1)}…` : text)
const isDirect = (c: Conversation) => c.kind === "dm" || c.kind === "group" || c.kind === "app"

const make = (initial: State, persist: boolean) => {
	let state = persist ? load(initial) : initial
	const me = seed.me
	const update = (f: (s: State) => State) => Effect.sync(() => {
		state = f(state)
		if (persist) keep(state)
	})
	const read = Effect.sync(() => state)
	const info = (id: string) => {
		const found = state.conversations.find((c) => c.id === id)
		return found === undefined ? Effect.fail(new ConversationNotFound({ id })) : Effect.succeed(found)
	}
	const personByName = (name: string) => state.people.find((p) => p.name === name)

	/** A message as the reader sees it: their reactions, its thread, whether it mentions them, saved, links. */
	const view = (m: ChannelMessage): ChannelMessage => {
		const replies = state.threads[m.id] ?? []
		const link = m.deleted === true ? undefined : firstLink(m.body)
		const preview = link === undefined ? undefined : seed.unfurlOf(link)
		return {
			...m,
			...(m.reactions === undefined ? {} : { reactions: m.reactions.map((r) => ({ ...r, mine: r.names?.includes(me.name) === true })) }),
			...(replies.length === 0 ? {} : {
				replies: {
					count: replies.length,
					participants: [...new Map(replies.map((r) => [r.actor.id, r.actor] as const)).values()].reverse().slice(0, 4),
					lastAt: replies.at(-1)!.at,
				},
			}),
			...(m.actor.id !== me.id && mentions(m.body, me) ? { mentioned: true } : {}),
			...(state.saved.includes(m.id) ? { saved: true } : {}),
			...(preview === undefined ? {} : { links: [preview] }),
		}
	}

	const unreadIn = (c: Conversation) => {
		const list = state.messages[c.id] ?? []
		const mark = state.lastRead[c.id] ?? null
		const from = mark === null ? 0 : list.findIndex((m) => m.id === mark) + 1
		return list.slice(Math.max(0, from)).filter((m) => m.actor.id !== me.id && m.deleted !== true)
	}
	const rowOf = (c: Conversation): SidebarRow => {
		const unread = unreadIn(c)
		const direct = isDirect(c) && c.kind !== "app"
		const other = state.people.find((p) => p.id === (seed.dmPerson[c.id] ?? c.members.find((m) => m !== me.id)))
		const count = direct ? unread.length : unread.filter((m) => mentions(m.body, me)).length
		return {
			id: c.id,
			name: c.name,
			kind: c.kind,
			href: `/c/${c.id}`,
			...(unread.length > 0 ? { unread: true } : {}),
			...(count > 0 ? { mentions: count } : {}),
			...(state.muted.includes(c.id) ? { muted: true } : {}),
			...(c.kind === "dm" && other !== undefined ? { presence: other.presence, ...(other.status === undefined ? {} : { status: other.status.emoji }) } : {}),
			...((state.drafts[c.id] ?? "").trim() !== "" ? { draft: true } : {}),
			...(c.kind === "group" ? { people: c.members.filter((m) => m !== me.id).flatMap((id) => state.people.filter((p) => p.id === id).map((p) => ({ id: p.id, name: p.name }))) } : {}),
		}
	}

	const activityOf = (): ReadonlyArray<ActivityItem> => {
		const items: Array<ActivityItem> = []
		const personActor = (a: Actor) => a
		for (const c of state.conversations) {
			const label = c.kind === "public" || c.kind === "private" ? `#${c.name}` : c.name
			const all = [...(state.messages[c.id] ?? []).map((m) => ({ m, parent: undefined as string | undefined })),
				...(state.messages[c.id] ?? []).flatMap((p) => (state.threads[p.id] ?? []).map((m) => ({ m, parent: p.id as string | undefined })))]
			for (const { m, parent } of all) {
				if (m.actor.id !== me.id && m.deleted !== true && mentions(m.body, me)) {
					const id = `mention:${m.id}`
					items.push({ id, kind: "mention", actor: personActor(m.actor), context: label, snippet: m.body, at: m.at, unread: !state.activityRead.includes(id),
						href: parent === undefined ? `/c/${c.id}` : `/c/${c.id}/t/${parent}` })
				}
				if (m.actor.id === me.id) {
					for (const r of m.reactions ?? []) {
						for (const name of r.names ?? []) {
							if (name === me.name) continue
							const who = personByName(name)
							if (who === undefined) continue
							const id = `reaction:${m.id}:${r.emoji}:${who.id}`
							items.push({ id, kind: "reaction", actor: { id: who.id, name: who.name, kind: who.kind }, emoji: r.emoji, context: label, snippet: m.body,
								at: new Date(Date.parse(m.at) + 7 * 60_000).toISOString(), unread: !state.activityRead.includes(id), href: `/c/${c.id}` })
						}
					}
				}
			}
			for (const p of state.messages[c.id] ?? []) {
				const replies = state.threads[p.id] ?? []
				if (!(p.actor.id === me.id || replies.some((r) => r.actor.id === me.id))) continue
				const lastMine = replies.findLastIndex((r) => r.actor.id === me.id)
				const after = replies.slice(lastMine + 1).filter((r) => r.actor.id !== me.id && !mentions(r.body, me))
				const last = after.at(-1)
				if (last === undefined) continue
				const mark = state.threadRead[p.id]
				const readUpTo = mark === undefined ? -1 : replies.findIndex((r) => r.id === mark)
				const others = new Set(after.map((r) => r.actor.id))
				items.push({ id: `thread:${p.id}`, kind: "thread", actor: last.actor, others: others.size - 1, context: label, snippet: last.body, at: last.at,
					unread: replies.findIndex((r) => r.id === last.id) > readUpTo, href: `/c/${c.id}/t/${p.id}` })
			}
		}
		return items
	}

	const findMessage = (id: string): { readonly where: "messages" | "threads"; readonly key: string; readonly message: ChannelMessage } | undefined => {
		for (const [key, list] of Object.entries(state.messages)) {
			const message = list.find((m) => m.id === id)
			if (message !== undefined) return { where: "messages", key, message }
		}
		for (const [key, list] of Object.entries(state.threads)) {
			const message = list.find((m) => m.id === id)
			if (message !== undefined) return { where: "threads", key, message }
		}
		return undefined
	}
	const mapMessage = (id: string, f: (m: ChannelMessage) => ChannelMessage) => update((s) => ({
		...s,
		messages: Object.fromEntries(Object.entries(s.messages).map(([k, list]) => [k, list.map((m) => (m.id === id ? f(m) : m))])),
		threads: Object.fromEntries(Object.entries(s.threads).map(([k, list]) => [k, list.map((m) => (m.id === id ? f(m) : m))])),
	}))
	const append = (conversation: string, message: ChannelMessage) => update((s) => ({ ...s, messages: { ...s.messages, [conversation]: [...(s.messages[conversation] ?? []), message] } }))
	const actorOf = (p: Person): Actor => ({ id: p.id, name: p.name, kind: p.kind })

	return Chat.of({
		workspace: roundTrip(Effect.sync((): Workspace => {
			const byId = new Map(state.conversations.map((c) => [c.id, c]))
			const sections: ReadonlyArray<SidebarSection> = state.sections.map((s) => ({
				id: s.id, label: s.label, collapsed: s.collapsed,
				rows: s.rows.flatMap((id) => { const c = byId.get(id); return c === undefined ? [] : [rowOf(c)] }),
			}))
			const rows = sections.flatMap((s) => s.rows)
			const activity = activityOf().filter((i) => i.unread && i.kind !== "reaction").length
			return {
				name: state.name,
				sections,
				unreadsOnly: state.unreadsOnly,
				conversations: state.conversations,
				people: state.people.map((p) => (p.id === me.id ? { ...p, presence: state.pausedUntil !== null ? "dnd" : state.away ? "away" : "active", ...(state.status === null ? {} : { status: state.status }) } : p)),
				dms: rows.filter((r) => r.kind === "dm" || r.kind === "group").reduce((n, r) => n + (r.mentions ?? 0), 0),
				activity,
				call: state.call,
			}
		})),
		conversation: (id, limit) => roundTrip(Effect.gen(function* () {
			const conversation = yield* info(id)
			const list = (state.messages[id] ?? []).filter((m) => !(m.deleted === true && (state.threads[m.id] ?? []).length === 0))
			return {
				conversation,
				messages: list.slice(-limit).map(view),
				more: list.length > limit,
				lastRead: state.lastRead[id] ?? null,
				notify: state.notify[id] ?? (isDirect(conversation) ? "all" : "all"),
				muted: state.muted.includes(id),
				draft: state.drafts[id] ?? "",
				next: state.posted + 1,
			}
		})),
		thread: (conversation, parent) => roundTrip(Effect.gen(function* () {
			yield* info(conversation)
			const found = (state.messages[conversation] ?? []).find((m) => m.id === parent)
			if (found === undefined) return yield* new ConversationNotFound({ id: `${conversation}/${parent}` })
			return { parent: view(found), replies: (state.threads[parent] ?? []).map(view) }
		})),
		post: (post) => roundTrip(Effect.gen(function* () {
			if (typeof navigator !== "undefined" && navigator.onLine === false) return yield* new ChatRefused({ reason: "You’re offline. Your message wasn’t sent." })
			const conversation = yield* Effect.mapError(info(post.conversation), () => new ChatRefused({ reason: "That conversation is gone." }))
			if (conversation.readOnly === true) return yield* new ChatRefused({ reason: "Only admins can post here." })
			const message: ChannelMessage = {
				id: post.id, actor: actorOf(me), at: post.at, body: post.body,
				...(post.files === undefined || post.files.length === 0 ? {} : { attachments: post.files.map((f) => ({ ...f })) }),
			}
			yield* update((s) => {
				const threads = post.parent === undefined ? s.threads : { ...s.threads, [post.parent]: [...(s.threads[post.parent] ?? []), message] }
				const parent = post.parent === undefined ? undefined : (s.messages[post.conversation] ?? []).find((m) => m.id === post.parent)
				const inChannel: ReadonlyArray<ChannelMessage> = post.parent === undefined
					? [message]
					: post.broadcast === true && parent !== undefined ? [{ ...message, id: `${message.id}-c`, fromThread: { parent: parent.id, snippet: clip(parent.body || parent.card?.title || "", 80) } }] : []
				const list = [...(s.messages[post.conversation] ?? []), ...inChannel]
				return {
					...s,
					threads,
					messages: { ...s.messages, [post.conversation]: list },
					// writing in a conversation reads it
					lastRead: inChannel.length > 0 ? { ...s.lastRead, [post.conversation]: list.at(-1)!.id } : s.lastRead,
					threadRead: post.parent === undefined ? s.threadRead : { ...s.threadRead, [post.parent]: message.id },
					drafts: post.parent === undefined ? { ...s.drafts, [post.conversation]: "" } : s.drafts,
					posted: s.posted + 1,
				}
			})
		})),
		edit: ({ id, body }) => roundTrip(Effect.gen(function* () {
			const found = findMessage(id)
			if (found === undefined || found.message.actor.id !== me.id) return yield* new ChatRefused({ reason: "You can only edit your own messages." })
			yield* mapMessage(id, (m) => ({ ...m, body, edited: true }))
		})),
		remove: (id) => roundTrip(mapMessage(id, ({ reactions: _, attachments: _a, card: _c, ...m }) => ({ ...m, body: "", deleted: true }))),
		react: ({ message, emoji, on }) => roundTrip(mapMessage(message, (m) => ({ ...m, reactions: toggleReaction(m.reactions ?? [], emoji, on, me.name) }))),
		save: ({ message, on }) => roundTrip(update((s) => ({ ...s, saved: on ? [...s.saved.filter((x) => x !== message), message] : s.saved.filter((x) => x !== message) }))),
		markRead: ({ conversation, message }) => roundTrip(update((s) => {
			const last = message ?? (s.messages[conversation] ?? []).at(-1)?.id ?? null
			return s.lastRead[conversation] === last ? s : { ...s, lastRead: { ...s.lastRead, [conversation]: last } }
		})),
		markUnread: ({ conversation, message }) => roundTrip(update((s) => {
			const list = s.messages[conversation] ?? []
			const at = list.findIndex((m) => m.id === message)
			return at < 0 ? s : { ...s, lastRead: { ...s.lastRead, [conversation]: at === 0 ? null : list[at - 1]!.id } }
		})),
		markThreadRead: ({ parent }) => roundTrip(update((s) => {
			const last = (s.threads[parent] ?? []).at(-1)?.id
			return last === undefined || s.threadRead[parent] === last ? s : { ...s, threadRead: { ...s.threadRead, [parent]: last } }
		})),
		setNotify: ({ conversation, level }) => roundTrip(update((s) => ({ ...s, notify: { ...s.notify, [conversation]: level } }))),
		setMuted: ({ conversation, muted }) => roundTrip(update((s) => ({ ...s, muted: muted ? [...s.muted.filter((m) => m !== conversation), conversation] : s.muted.filter((m) => m !== conversation) }))),
		moveRow: ({ row, section, index }) => roundTrip(update((s) => {
			const without = s.sections.map((x) => ({ ...x, rows: x.rows.filter((r) => r !== row) }))
			return { ...s, sections: without.map((x) => x.id !== section ? x : { ...x, rows: [...x.rows.slice(0, index), row, ...x.rows.slice(index)] }) }
		})),
		toggleSection: ({ section, collapsed }) => roundTrip(update((s) => ({ ...s, sections: s.sections.map((x) => (x.id === section ? { ...x, collapsed } : x)) }))),
		setUnreadsOnly: (on) => roundTrip(update((s) => ({ ...s, unreadsOnly: on }))),
		// drafts save without a delay: they're written as the reader types
		saveDraft: ({ conversation, text }) => update((s) => ((s.drafts[conversation] ?? "") === text ? s : { ...s, drafts: { ...s.drafts, [conversation]: text } })),
		me: roundTrip(Effect.sync((): Me => ({
			person: { ...me, presence: state.pausedUntil !== null ? "dnd" : state.away ? "away" : "active", ...(state.status === null ? {} : { status: state.status }) },
			away: state.away,
			pausedUntil: state.pausedUntil,
		}))),
		setStatus: (status) => roundTrip(update((s) => ({ ...s, status }))),
		setAway: (away) => roundTrip(update((s) => ({ ...s, away }))),
		pause: (until) => roundTrip(update((s) => ({ ...s, pausedUntil: until }))),
		activity: roundTrip(Effect.sync(() => ({ items: activityOf() }))),
		markActivityRead: (ids) => roundTrip(update((s) => {
			const threads = ids.filter((id) => id.startsWith("thread:")).map((id) => id.slice("thread:".length))
			const threadRead = { ...s.threadRead }
			for (const parent of threads) {
				const last = (s.threads[parent] ?? []).at(-1)?.id
				if (last !== undefined) threadRead[parent] = last
			}
			return { ...s, threadRead, activityRead: [...new Set([...s.activityRead, ...ids.filter((id) => !id.startsWith("thread:"))])] }
		})),
		search: (query) => roundTrip(Effect.sync((): SearchResults => {
			const { text, scopes } = parseSearchQuery(query)
			const q = text.toLowerCase()
			const from = (scopes["from:"] ?? []).map((v) => v.replace(/^@/u, "").toLowerCase())
			const where = (scopes["in:"] ?? []).map((v) => v.replace(/^#/u, "").toLowerCase())
			const has = scopes["has:"] ?? []
			const byFrom = (a: Actor) => from.length === 0 || from.some((f) => a.id === f || a.name.toLowerCase().includes(f))
			const inConv = (c: Conversation) => where.length === 0 || where.some((w) => c.id === w || c.name.toLowerCase() === w)
			const label = (c: Conversation) => (c.kind === "public" || c.kind === "private" ? `#${c.name}` : c.name)
			const results: Array<SearchResult & { readonly at: number }> = []
			const files: Array<SearchResult> = []
			const scoped = from.length > 0 || where.length > 0 || has.length > 0
			for (const c of state.conversations) {
				if (!inConv(c)) continue
				const all = [...(state.messages[c.id] ?? []).map((m) => ({ m, parent: undefined as string | undefined })),
					...(state.messages[c.id] ?? []).flatMap((p) => (state.threads[p.id] ?? []).map((m) => ({ m, parent: p.id as string | undefined })))]
				for (const { m, parent } of all) {
					if (m.deleted === true || !byFrom(m.actor)) continue
					const words = `${m.body} ${m.card?.title ?? ""}`.toLowerCase()
					const hit = q === "" ? scoped : words.includes(q)
					if (has.includes("file") && (m.attachments ?? []).length === 0) continue
					if (has.includes("link") && firstLink(m.body) === undefined) continue
					const href = parent === undefined ? `/c/${c.id}` : `/c/${c.id}/t/${parent}`
					if (hit) {
						results.push({ at: Date.parse(m.at), id: `message:${m.id}`, title: `${m.actor.name} in ${label(c)}`, snippet: m.body || m.card?.title || "", source: "Messages",
							meta: new Date(m.at).toLocaleDateString("en-US", { month: "short", day: "numeric" }), href })
					}
					for (const f of m.attachments ?? []) {
						if (q === "" ? scoped : f.name.toLowerCase().includes(q) || hit) {
							files.push({ id: `file:${m.id}:${f.id}`, title: f.name, path: `${m.actor.name} in ${label(c)}`, source: "Files", href })
						}
					}
				}
			}
			const channels: ReadonlyArray<SearchResult> = q === "" || scoped ? [] : state.conversations
				.filter((c) => (c.kind === "public" || c.kind === "private") && c.name.toLowerCase().includes(q))
				.map((c) => ({ id: `channel:${c.id}`, title: `#${c.name}`, snippet: c.topic, source: "Channels", meta: `${c.memberCount} members`, href: `/c/${c.id}` }))
			const people: ReadonlyArray<SearchResult> = q === "" || scoped ? [] : state.people
				.filter((p) => p.kind === "person" && p.name.toLowerCase().includes(q))
				.map((p) => {
					const dm = state.conversations.find((c) => c.kind === "dm" && c.members.includes(p.id) && c.members.includes(me.id) && p.id !== me.id)
					return { id: `person:${p.id}`, title: p.name, snippet: p.title, source: "People", href: dm === undefined ? "/dms" : `/c/${dm.id}` }
				})
			const messages = results.sort((a, b) => b.at - a.at).slice(0, 30).map(({ at: _, ...r }) => r)
			const all = [...messages, ...files.slice(0, 10), ...channels, ...people]
			return { results: all, total: results.length + files.length + channels.length + people.length }
		})),
		joinCall: (conversation, at) => roundTrip(update((s) => {
			const current = s.call !== null && s.call.conversation === conversation ? s.call : { conversation, startedAt: at, participants: [] }
			return { ...s, call: { ...current, participants: [...current.participants.filter((p) => p.id !== me.id), { id: me.id, name: me.name }] } }
		})),
		leaveCall: roundTrip(update((s) => {
			if (s.call === null) return s
			const participants = s.call.participants.filter((p) => p.id !== me.id)
			return { ...s, call: participants.length === 0 ? null : { ...s.call, participants } }
		})),
		act: ({ message, action, at }) => roundTrip(Effect.gen(function* () {
			const found = findMessage(message)
			if (found === undefined) return
			if (action === "retry-deploy") {
				yield* append(found.key, { id: `${message}-retry-${state.posted}`, actor: actorOf(seed.ci), at, body: "",
					card: { title: "Deploy #483 to staging passed", tone: "success", fields: [{ label: "Step", value: "migrate, then release" }, { label: "Took", value: "3m 02s" }] } })
				yield* update((s) => ({ ...s, posted: s.posted + 1 }))
				return
			}
			if (action.startsWith("vote-")) {
				const previous = state.vote
				const next = previous === action ? null : action
				yield* update((s) => ({ ...s, vote: next }))
				yield* mapMessage(message, (m) => m.card === undefined ? m : {
					...m,
					card: {
						...m.card,
						actions: (m.card.actions ?? []).map((a) => {
							const count = Number(/(\d+)$/u.exec(a.label)?.[1] ?? 0) + (a.id === next ? 1 : 0) - (a.id === previous ? 1 : 0)
							return { ...a, label: a.label.replace(/\d+$/u, String(count)), primary: a.id === next }
						}),
					},
				})
			}
		})),
		answer: ({ conversation, to, id, at }) => roundTrip(Effect.gen(function* () {
			const text = seed.replyFor(conversation, to)
			const who = seed.replierOf[conversation]
			if (text === undefined || who === undefined) return false
			yield* append(conversation, { id, actor: actorOf(who), at, body: text })
			return true
		})),
	})
}
