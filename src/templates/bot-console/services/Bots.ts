import { Clock, Context, Duration, Effect, Fiber, Layer, Ref, Stream, SubscriptionRef } from "effect"
import { roundTrip, SampleLatency } from "../../shared/sample.ts"
import {
	type Bot, BotNotFound, type BotProfile, BotRefused, type ChatEntry, type MemoryEntry, type Permissions, type Routine, type Session, type Skill,
} from "../domain/Bot.ts"
import { scriptFor, seedBots, seedMemory, seedPermissions, seedRoutines, seedSessions, seedSkills } from "./seed.ts"

// Every read and write the bot console makes goes through this service. Queries and Commands
// capture it; no page names it. To run real bots, implement `Bots` over your agent runtime (HTTP,
// a socket, a queue) and point `BotsLive` at your Layer. `session` is a stream: push each step, frame
// and token as it happens and the chat and computer pane follow.

export type RoutineAction = "pause" | "resume" | "test" | "approve" | "decline" | "delete"
export type SkillChange =
	| { readonly _tag: "Save"; readonly skill: string | null; readonly name: string; readonly description: string; readonly body: string }
	| { readonly _tag: "Enable"; readonly skill: string; readonly on: boolean }
	| { readonly _tag: "Default"; readonly skill: string; readonly on: boolean }
	| { readonly _tag: "Accept"; readonly skill: string }
	| { readonly _tag: "Decline"; readonly skill: string }
	| { readonly _tag: "Delete"; readonly skill: string }
export type MemoryChange =
	| { readonly _tag: "Correct"; readonly entry: string; readonly text: string }
	| { readonly _tag: "Forget"; readonly entry: string }
	| { readonly _tag: "Approve"; readonly entry: string }
	| { readonly _tag: "Reject"; readonly entry: string }
	| { readonly _tag: "Reset" }

export class Bots extends Context.Service<Bots, {
	readonly list: Effect.Effect<ReadonlyArray<Bot>>
	readonly makePrimary: (bot: string) => Effect.Effect<void, BotNotFound>
	readonly saveProfile: (bot: string, profile: BotProfile) => Effect.Effect<Bot, BotRefused | BotNotFound>
	readonly permissions: (bot: string) => Effect.Effect<Permissions, BotNotFound>
	readonly setPermission: (bot: string, key: keyof Permissions, on: boolean) => Effect.Effect<Permissions, BotRefused | BotNotFound>
	/** the conversation and the computer, live: a new element for every change */
	readonly session: (bot: string) => Stream.Stream<Session, BotNotFound>
	readonly send: (bot: string, text: string) => Effect.Effect<void, BotRefused | BotNotFound>
	readonly stop: (bot: string) => Effect.Effect<void>
	readonly control: (bot: string, who: "person" | "agent") => Effect.Effect<void, BotNotFound>
	readonly skills: (bot: string) => Effect.Effect<ReadonlyArray<Skill>>
	readonly changeSkill: (bot: string, change: SkillChange) => Effect.Effect<void, BotRefused>
	readonly routines: (bot: string) => Effect.Effect<ReadonlyArray<Routine>>
	readonly changeRoutine: (bot: string, routine: string, action: RoutineAction) => Effect.Effect<void, BotRefused>
	readonly memory: (bot: string) => Effect.Effect<ReadonlyArray<MemoryEntry>>
	readonly changeMemory: (bot: string, change: MemoryChange) => Effect.Effect<void, BotRefused>
	/** adds each text as a remembered entry; answers how many were new */
	readonly importMemories: (bot: string, texts: ReadonlyArray<string>) => Effect.Effect<number, BotNotFound>
}>()("bot-console/Bots") {
	/**
	 * An in-memory console with three sample bots and a short delay on every call. A message runs a
	 * scripted reply: steps that move the computer from page to page, then text that streams in.
	 */
	static readonly sample = Layer.effect(Bots, Effect.gen(function* () {
		const bots = yield* Ref.make(seedBots)
		const permissions = yield* Ref.make(seedPermissions)
		const skills = yield* Ref.make(seedSkills)
		const routines = yield* Ref.make(seedRoutines)
		const memory = yield* Ref.make(seedMemory)
		const sessions = yield* SubscriptionRef.make(seedSessions)
		const runs = new Map<string, Fiber.Fiber<void>>()
		let ids = 100
		const nextId = (prefix: string) => `${prefix}${++ids}`
		const now = Effect.map(Clock.currentTimeMillis, (ms) => new Date(ms).toISOString())

		const find = (bot: string) => Effect.flatMap(Ref.get(bots), (all) => {
			const found = all.find((b) => b.id === bot)
			return found === undefined ? Effect.fail(new BotNotFound({ bot })) : Effect.succeed(found)
		})
		const patchSession = (bot: string, f: (session: Session) => Session) =>
			SubscriptionRef.update(sessions, (all) => (all[bot] === undefined ? all : { ...all, [bot]: f(all[bot]) }))
		const patchReply = (bot: string, id: string, f: (entry: Extract<ChatEntry, { _tag: "Reply" }>) => ChatEntry) =>
			patchSession(bot, (s) => ({ ...s, entries: s.entries.map((e) => (e._tag === "Reply" && e.id === id ? f(e) : e)) }))
		const pause = (factor: number) => Effect.flatMap(Effect.service(SampleLatency), (ms) => (ms > 0 ? Effect.sleep(Duration.millis(ms * factor)) : Effect.void))

		/** The scripted run: each step runs, moves the computer, then the reply streams in. */
		const run = (bot: Bot, reply: string, text: string) => Effect.gen(function* () {
			const script = scriptFor(bot, text)
			yield* pause(4)
			for (const { step, screen, url, activity } of script.steps) {
				yield* patchReply(bot.id, reply, (e) => ({ ...e, steps: [...e.steps, { ...step, status: "running" }] }))
				yield* patchSession(bot.id, (s) => ({ ...s, screen: { ...s.screen, state: "live", activity, ...(url === undefined ? {} : { url }), page: screen ?? s.screen.page } }))
				yield* pause(5)
				yield* patchReply(bot.id, reply, (e) => ({ ...e, steps: e.steps.map((s) => (s.id === step.id ? { ...step, duration: `${(1 + step.id.length / 5).toFixed(1)}s` } : s)) }))
			}
			const words = script.reply.split(/(?<= )/u)
			yield* patchReply(bot.id, reply, (e) => ({ ...e, status: "streaming", thought: script.thought }))
			for (let i = 0; i < words.length; i += 4) {
				yield* patchReply(bot.id, reply, (e) => ({ ...e, text: words.slice(0, i + 4).join("") }))
				yield* pause(0.5)
			}
			yield* patchReply(bot.id, reply, (e) => ({ ...e, status: "succeeded", text: script.reply }))
			yield* patchSession(bot.id, (s) => ({ ...s, running: false, screen: { ...s.screen, state: "idle", activity: undefined } as Session["screen"] }))
		}).pipe(Effect.ensuring(Effect.sync(() => runs.delete(bot.id))))

		const listChange = <A extends { readonly id: string }>(ref: Ref.Ref<Readonly<Record<string, ReadonlyArray<A>>>>, bot: string, f: (all: ReadonlyArray<A>) => ReadonlyArray<A>) =>
			Ref.update(ref, (all) => ({ ...all, [bot]: f(all[bot] ?? []) }))

		return Bots.of({
			list: roundTrip(Ref.get(bots)),
			makePrimary: (bot) => roundTrip(Effect.gen(function* () {
				yield* find(bot)
				yield* Ref.update(bots, (all) => all.map((b) => ({ ...b, primary: b.id === bot })))
			})),
			saveProfile: (bot, profile) => roundTrip(Effect.gen(function* () {
				const found = yield* find(bot)
				if (profile.name.trim() === "") return yield* new BotRefused({ reason: "A bot needs a name." })
				const saved = { ...found, ...profile, name: profile.name.trim() }
				yield* Ref.update(bots, (all) => all.map((b) => (b.id === bot ? saved : b)))
				return saved
			})),
			permissions: (bot) => roundTrip(Effect.flatMap(find(bot), () => Effect.map(Ref.get(permissions), (all) => all[bot]!))),
			setPermission: (bot, key, on) => roundTrip(Effect.gen(function* () {
				yield* find(bot)
				if (key === "purchases" && on) return yield* new BotRefused({ reason: "Set a spending limit in billing before a bot can buy things." })
				const all = yield* Ref.updateAndGet(permissions, (all) => ({ ...all, [bot]: { ...all[bot]!, [key]: on } }))
				return all[bot]!
			})),
			session: (bot) => Stream.unwrap(Effect.map(find(bot), () =>
				SubscriptionRef.changes(sessions).pipe(Stream.map((all) => all[bot]!), Stream.changes))),
			send: (bot, text) => roundTrip(Effect.gen(function* () {
				const found = yield* find(bot)
				if (runs.has(bot)) return yield* new BotRefused({ reason: `${found.name} is still working. Stop it or wait for the reply.` })
				const at = yield* now
				const reply = nextId("reply-")
				yield* patchSession(bot, (s) => ({
					...s, running: true,
					entries: [...s.entries, { _tag: "Person", id: nextId("msg-"), text, at }, { _tag: "Reply", id: reply, text: "", at, status: "waiting", steps: [] }],
				}))
				runs.set(bot, yield* Effect.forkDetach(run(found, reply, text)))
			})),
			stop: (bot) => roundTrip(Effect.gen(function* () {
				const fiber = runs.get(bot)
				if (fiber !== undefined) yield* Fiber.interrupt(fiber)
				yield* patchSession(bot, (s) => ({
					...s, running: false,
					screen: { ...s.screen, state: "idle", activity: undefined } as Session["screen"],
					entries: s.entries.map((e) => (e._tag === "Reply" && (e.status === "waiting" || e.status === "streaming")
						? { ...e, status: "stopped", steps: e.steps.map((step) => (step.status === "running" ? { ...step, status: "stopped" } : step)) }
						: e)),
				}))
			})),
			control: (bot, who) => roundTrip(Effect.flatMap(find(bot), (found) =>
				patchSession(bot, (s) => ({ ...s, screen: { ...s.screen, control: who, state: "live", activity: who === "person" ? `You have control; ${found.name} waits` : undefined } as Session["screen"] })))),
			skills: (bot) => roundTrip(Effect.map(Ref.get(skills), (all) => all[bot] ?? [])),
			changeSkill: (bot, change) => roundTrip(Effect.gen(function* () {
				switch (change._tag) {
					case "Save": {
						if (change.name.trim() === "") return yield* new BotRefused({ reason: "A skill needs a name." })
						const fields = { name: change.name.trim(), description: change.description.trim(), body: change.body }
						return yield* listChange(skills, bot, (all) => change.skill === null
							? [...all, { id: nextId("skill-"), ...fields, enabled: true, origin: "Written by Ada", version: "v1" }]
							: all.map((s) => (s.id === change.skill ? { ...s, ...fields } : s)))
					}
					case "Enable": return yield* listChange(skills, bot, (all) => all.map((s) => (s.id === change.skill ? { ...s, enabled: change.on } : s)))
					case "Default": return yield* listChange(skills, bot, (all) => all.map((s) => (s.id === change.skill ? { ...s, isDefault: change.on } : s)))
					case "Accept": return yield* listChange(skills, bot, (all) => all.map((s) => (s.id === change.skill ? { ...s, draft: false, enabled: true } : s)))
					case "Decline":
					case "Delete": return yield* listChange(skills, bot, (all) => all.filter((s) => s.id !== change.skill))
				}
			})),
			routines: (bot) => roundTrip(Effect.map(Ref.get(routines), (all) => all[bot] ?? [])),
			changeRoutine: (bot, routine, action) => roundTrip(Effect.gen(function* () {
				const at = yield* now
				if (action === "delete" || action === "decline") return yield* listChange(routines, bot, (all) => all.filter((r) => r.id !== routine))
				return yield* listChange(routines, bot, (all) => all.map((r) => {
					if (r.id !== routine) return r
					if (action === "pause") return { ...r, state: "paused" as const, nextRun: null }
					if (action === "resume" || action === "approve") return { ...r, state: "active" as const }
					return { ...r, lastResults: [{ id: nextId("result-"), at, status: "succeeded" as const }, ...r.lastResults].slice(0, 5) }
				}))
			})),
			memory: (bot) => roundTrip(Effect.map(Ref.get(memory), (all) => all[bot] ?? [])),
			changeMemory: (bot, change) => roundTrip(Effect.gen(function* () {
				switch (change._tag) {
					case "Correct": {
						if (change.text.trim() === "") return yield* new BotRefused({ reason: "A memory can't be empty. Forget it instead." })
						return yield* listChange(memory, bot, (all) => all.map((e) => (e.id === change.entry ? { ...e, text: change.text.trim() } : e)))
					}
					case "Approve": return yield* listChange(memory, bot, (all) => all.map((e) => (e.id === change.entry ? { ...e, state: "remembered" as const } : e)))
					case "Forget":
					case "Reject": return yield* listChange(memory, bot, (all) => all.filter((e) => e.id !== change.entry))
					case "Reset": return yield* listChange(memory, bot, () => [])
				}
			})),
			importMemories: (bot, texts) => roundTrip(Effect.gen(function* () {
				yield* find(bot)
				const at = yield* now
				const known = new Set(((yield* Ref.get(memory))[bot] ?? []).map((e) => e.text.toLowerCase()))
				const fresh = texts.filter((text) => !known.has(text.toLowerCase()))
				yield* listChange(memory, bot, (all) => [...all, ...fresh.map((text): MemoryEntry => ({
					id: nextId("mem-"), text, state: "remembered", savedAt: at, source: { label: "Imported" }, author: "Imported by Ada", group: "Imported",
				}))])
				return fresh.length
			})),
		})
	}))
}

/** The implementation the app runs. Swap in your backend's Layer here. */
export const BotsLive = Bots.sample
