import { Clock, Context, Duration, Effect, Layer, Ref, Stream } from "effect"
import type { ChatModel, Rating } from "../../../domain/Chat.ts"
import type { SharedLink } from "../../../chat/ShareConversation.ts"
import type { MessageAttachment } from "../../../kit/Thread.ts"
import { roundTrip, SampleLatency } from "../../shared/sample.ts"
import {
	type ChatList, type ChatNode, ChatNotFound, ChatRefused, type ChatSettings, type Conversation, pathOf, type ReplyChunk, ROOT, titleFrom,
} from "../domain/Chat.ts"
import { answerTo } from "./answers.ts"
import { chunksFor, defaultSettings, models, projects, seedConversations, transcriptAt } from "./seed.ts"

// Every read and write the chat app makes goes through this service: the chats and their messages,
// the answers as they stream, sharing, ratings and settings. Queries and Commands capture it; no page
// names it. To use your backend, implement `Chats` (your API for storage, your model provider for
// `ask`, your speech-to-text for `transcribe`) and point `ChatsLive` at your Layer.

/** One question and the answer to write: a new message from the person, or another answer to one. */
export interface AskRequest {
	readonly conversation: string
	readonly model: string
	/** the person's new message; left out to answer `reply.parent` again (Retry) */
	readonly user?: { readonly id: string; readonly parent: string | null; readonly body: string; readonly attachments?: ReadonlyArray<MessageAttachment> | undefined } | undefined
	readonly reply: { readonly id: string; readonly parent: string }
}

export class Chats extends Context.Service<Chats, {
	readonly list: Effect.Effect<ChatList>
	readonly conversation: (id: string) => Effect.Effect<Conversation, ChatNotFound>
	readonly models: Effect.Effect<ReadonlyArray<ChatModel>>
	/**
	 * Stores the person's message (starting the chat if it's new), then streams the answer. The
	 * answer is stored when the stream ends, or as far as it got when it's stopped.
	 */
	readonly ask: (request: AskRequest) => Stream.Stream<ReplyChunk>
	/** shows another version of a message: `child` under `parent` */
	readonly select: (conversation: string, parent: string, child: string) => Effect.Effect<void, ChatNotFound>
	readonly setModel: (conversation: string, model: string) => Effect.Effect<void, ChatNotFound>
	readonly rename: (id: string, title: string) => Effect.Effect<void, ChatNotFound>
	readonly pin: (id: string, pinned: boolean) => Effect.Effect<void, ChatNotFound>
	readonly move: (id: string, project: string | null) => Effect.Effect<void, ChatNotFound>
	/** deletes a chat; `restore` brings it back while the app offers Undo */
	readonly remove: (id: string) => Effect.Effect<void, ChatNotFound>
	readonly restore: (id: string) => Effect.Effect<void, ChatNotFound>
	readonly rate: (conversation: string, message: string, rating: Rating | null) => Effect.Effect<void, ChatNotFound>
	readonly feedback: (conversation: string, message: string, reasons: ReadonlyArray<string>, comment: string) => Effect.Effect<void, ChatNotFound>
	readonly share: (id: string, showName: boolean) => Effect.Effect<SharedLink, ChatNotFound>
	readonly unshare: (id: string) => Effect.Effect<void, ChatNotFound>
	/** a new chat that starts with a summary of `id`; answers the new chat's id */
	readonly summarize: (id: string, into: string) => Effect.Effect<string, ChatNotFound>
	readonly settings: Effect.Effect<ChatSettings>
	readonly saveSettings: (settings: ChatSettings) => Effect.Effect<ChatSettings, ChatRefused>
	/** what was said in a recording */
	readonly transcribe: (audio: Blob, seconds: number) => Effect.Effect<string, ChatRefused>
}>()("ai-chat/Chats") {
	/**
	 * An in-memory account with sample chats, a short delay on every call, and answers streamed a few
	 * words at a time. `conversations` replaces the sample chats (the tests' worst case uses it).
	 */
	static readonly sampleWith = (conversations: (now: number) => ReadonlyArray<Conversation> = seedConversations) =>
		Layer.effect(Chats, Effect.gen(function* () {
			const started = yield* Clock.currentTimeMillis
			const chats = yield* Ref.make<ReadonlyArray<Conversation>>(conversations(started))
			const deleted = yield* Ref.make<ReadonlyArray<Conversation>>([])
			const settings = yield* Ref.make(defaultSettings)
			const nowIso = Effect.map(Clock.currentTimeMillis, (ms) => new Date(ms).toISOString())
			const find = (id: string) => Effect.flatMap(Ref.get(chats), (all) => {
				const found = all.find((c) => c.id === id)
				return found === undefined ? Effect.fail(new ChatNotFound({ id })) : Effect.succeed(found)
			})
			const change = (id: string, f: (chat: Conversation) => Conversation) =>
				Effect.flatMap(find(id), () => Ref.update(chats, (all) => all.map((c) => (c.id === id ? f(c) : c))))
			const touch = (chat: Conversation, at: string): Conversation => ({ ...chat, updatedAt: at })
			return Chats.of({
				list: roundTrip(Effect.map(Ref.get(chats), (all) => ({
					conversations: all.map(({ id, title, updatedAt, pinned, project, link }) => ({
						id, title, updatedAt,
						...(pinned === undefined ? {} : { pinned }),
						...(project === undefined ? {} : { project }),
						...(link === null ? {} : { shared: true }),
					})),
					projects,
				}))),
				conversation: (id) => roundTrip(find(id)),
				models: roundTrip(Effect.succeed(models)),
				ask: (request) => Stream.unwrap(Effect.gen(function* () {
					const pause = yield* Effect.service(SampleLatency)
					const at = yield* nowIso
					const user = request.user
					if (user !== undefined) {
						const node: ChatNode = { id: user.id, parent: user.parent, role: "user", body: user.body, at, ...(user.attachments === undefined || user.attachments.length === 0 ? {} : { attachments: user.attachments }) }
						const exists = (yield* Ref.get(chats)).some((c) => c.id === request.conversation)
						if (!exists) {
							yield* Ref.update(chats, (all) => [{ id: request.conversation, title: titleFrom(user.body), updatedAt: at, model: request.model, nodes: [], selected: {}, link: null }, ...all])
						}
						yield* Ref.update(chats, (all) => all.map((c) => c.id !== request.conversation ? c : touch({
							...c,
							nodes: [...c.nodes, node],
							selected: { ...c.selected, [user.parent ?? ROOT]: node.id },
						}, at)))
					}
					const chat = yield* Effect.orDie(find(request.conversation))
					const question = chat.nodes.find((n) => n.id === request.reply.parent)
					const variant = chat.nodes.filter((n) => n.parent === request.reply.parent).length
					const model = models.find((m) => m.id === request.model)
					const answer = answerTo(question?.body ?? "", (question?.attachments ?? []).some((a) => a.type?.startsWith("image/") === true), variant)
					const chunks = chunksFor(answer, model, question?.body ?? "")
					const written = yield* Ref.make({ body: "", thinking: "", seconds: 0, steps: [] as ReadonlyArray<NonNullable<ChatNode["steps"]>[number]>, done: false })
					return Stream.fromIterable(chunks).pipe(
						Stream.mapEffect((chunk) => pause <= 0 ? Effect.succeed(chunk)
							: Effect.as(Effect.sleep(Duration.millis(chunk._tag === "Thinking" ? 45 : chunk._tag === "Step" ? 900 : 22)), chunk)),
						Stream.tap((chunk) => Ref.update(written, (w) => {
							switch (chunk._tag) {
								case "Thinking": return { ...w, thinking: w.thinking + chunk.text }
								case "Thought": return { ...w, seconds: chunk.seconds }
								case "Step": return { ...w, steps: [...w.steps.filter((s) => s.id !== chunk.step.id), chunk.step] }
								case "Text": return { ...w, body: w.body + chunk.text }
							}
						})),
						Stream.onEnd(Ref.update(written, (w) => ({ ...w, done: true }))),
						Stream.ensuring(Effect.gen(function* () {
							const w = yield* Ref.get(written)
							const end = yield* nowIso
							const node: ChatNode = {
								id: request.reply.id,
								parent: request.reply.parent,
								role: "assistant",
								body: w.body,
								at: end,
								model: request.model,
								...(w.thinking === "" ? {} : { reasoning: { text: w.thinking.trim(), seconds: w.seconds || 1 } }),
								...(w.steps.length === 0 ? {} : { steps: w.steps }),
								...(w.done ? {} : { end: { status: "stopped" as const, reason: "Stopped" } }),
							}
							yield* Ref.update(chats, (all) => all.map((c) => c.id !== request.conversation ? c : touch({
								...c,
								nodes: [...c.nodes.filter((n) => n.id !== node.id), node],
								selected: { ...c.selected, [request.reply.parent]: node.id },
							}, end)))
						})),
					)
				})),
				select: (conversation, parent, child) => roundTrip(change(conversation, (c) => ({ ...c, selected: { ...c.selected, [parent]: child } }))),
				setModel: (conversation, model) => roundTrip(Effect.catchTag(change(conversation, (c) => ({ ...c, model })), "ChatNotFound", () => Effect.void)),
				rename: (id, title) => roundTrip(change(id, (c) => ({ ...c, title }))),
				pin: (id, pinned) => roundTrip(change(id, (c) => ({ ...c, pinned }))),
				move: (id, project) => roundTrip(change(id, (c) => ({ ...c, project }))),
				remove: (id) => roundTrip(Effect.gen(function* () {
					const chat = yield* find(id)
					yield* Ref.update(chats, (all) => all.filter((c) => c.id !== id))
					yield* Ref.update(deleted, (all) => [chat, ...all.filter((c) => c.id !== id)])
				})),
				restore: (id) => roundTrip(Effect.gen(function* () {
					const chat = (yield* Ref.get(deleted)).find((c) => c.id === id)
					if (chat === undefined) return yield* new ChatNotFound({ id })
					yield* Ref.update(deleted, (all) => all.filter((c) => c.id !== id))
					yield* Ref.update(chats, (all) => [...all, chat])
				})),
				rate: (conversation, message, rating) => roundTrip(change(conversation, (c) => ({
					...c,
					nodes: c.nodes.map((n) => {
						if (n.id !== message) return n
						const { feedback: _, ...rest } = n
						return rating === null ? rest : { ...rest, feedback: rating }
					}),
				}))),
				feedback: (conversation) => roundTrip(Effect.asVoid(find(conversation))),
				share: (id, showName) => roundTrip(Effect.gen(function* () {
					const chat = yield* find(id)
					const link: SharedLink = {
						url: `https://chat.example.com/share/${id}-${chat.nodes.length.toString(36)}${(yield* Clock.currentTimeMillis).toString(36).slice(-5)}`,
						createdAt: yield* nowIso,
						messages: pathOf(chat.nodes, chat.selected).length,
						showName,
					}
					yield* change(id, (c) => ({ ...c, link }))
					return link
				})),
				unshare: (id) => roundTrip(change(id, (c) => ({ ...c, link: null }))),
				summarize: (id, into) => roundTrip(Effect.gen(function* () {
					const chat = yield* find(id)
					const at = yield* nowIso
					const asked = pathOf(chat.nodes, chat.selected).filter((p) => p.node.role === "user").map((p) => p.node.body)
					const summary = `**Summary of “${chat.title}”**\n\n${asked.length === 0 ? "Nothing was asked yet." : asked.slice(-5).map((q) => `- You asked: ${titleFrom(q)}`).join("\n")}\n\nI'll keep this in mind. What's next?`
					yield* Ref.update(chats, (all) => [{
						id: into,
						title: `${chat.title} (continued)`,
						updatedAt: at,
						...(chat.project === undefined ? {} : { project: chat.project }),
						model: chat.model,
						nodes: [{ id: `${into}-summary`, parent: null, role: "assistant" as const, body: summary, at, model: chat.model }],
						selected: {},
						link: null,
					}, ...all])
					return into
				})),
				settings: roundTrip(Ref.get(settings)),
				saveSettings: (next) => roundTrip(Effect.gen(function* () {
					if (next.instructions.length > 1_500) return yield* new ChatRefused({ reason: "Custom instructions can be up to 1,500 characters." })
					yield* Ref.set(settings, next)
					return next
				})),
				transcribe: (_audio, seconds) => roundTrip(seconds < 0.4
					? Effect.fail(new ChatRefused({ reason: "That was too short to hear. Hold the mic a little longer." }))
					: Effect.succeed(transcriptAt(seconds))),
			})
		}))

	static readonly sample = Chats.sampleWith()
}

/** The implementation the app runs. Swap in your backend's Layer here. */
export const ChatsLive = Chats.sample
