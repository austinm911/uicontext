import { Clock, Context, Duration, Effect, Fiber, Layer, Stream, SubscriptionRef } from "effect"
import type { Persona } from "../../../kit/Persona.ts"
import { roundTrip, SampleLatency } from "../../shared/sample.ts"
import {
	type Agent, type AgentFile, AgentNotFound, AgentRefused, type Entry, type MemoryEntry, type Routine, scheduleFrom, type Screen, type Session, type Skill,
} from "../domain/Agent.ts"
import { type Card, respond } from "./intents.ts"
import { seed, type State, work } from "./seed.ts"

// Every read and write the bot console makes goes through this service. Queries and Commands
// capture it; no page names it. To run real agents, implement `Agents` over your agent runtime (HTTP,
// a socket, a queue) and point `AgentsLive` at your Layer. The streams are the live parts: push each
// status, message, frame and card as it happens and the list, the conversation and the screen follow.

export type MemoryChange =
	| { readonly _tag: "Correct"; readonly entry: string; readonly text: string }
	| { readonly _tag: "Forget"; readonly entry: string }
	| { readonly _tag: "Approve"; readonly entry: string }
	| { readonly _tag: "Reset" }
export type SkillChange =
	| { readonly _tag: "Enable"; readonly skill: string; readonly on: boolean }
	| { readonly _tag: "Accept"; readonly skill: string }
	| { readonly _tag: "Delete"; readonly skill: string }

export interface RoutineFields {
	readonly name: string
	readonly instruction: string
	readonly schedules: ReadonlyArray<string>
}

const priyaCard: Card = {
	title: "Reply to Priya Anand", tool: "mail.send",
	fields: [
		{ label: "To", value: "priya.anand@alder-supply.example" },
		{ label: "Subject", value: "Re: Remittance for invoice 4410" },
		{ label: "Message", value: "Hi Priya, thanks for the remittance. We've matched the $1,920.00 to invoice 4410 and marked it paid.\n\nBest,\nAda", kind: "long" },
	],
	choices: [{ id: "send", label: "Send", primary: true }, { id: "discard", label: "Discard", dismiss: true }],
	then: {
		send: { doing: ["Sending"], reply: "Sent. Inbox is at 2.", status: "Inbox at 2. Reply to Priya sent." },
		discard: { reply: "Discarded the draft. It's still in your inbox when you want it.", status: "Inbox at 3. Draft discarded." },
	},
}

const payCard: Card = {
	title: "Pay 3 invoices due Friday", tool: "payments.send",
	fields: [
		{ label: "To", value: "Alder Supply" },
		{ label: "Invoices", value: "4410, 4416, 4421" },
		{ label: "Total", value: "$4,182.50" },
		{ label: "From", value: "Operating account ••4417" },
	],
	choices: [{ id: "pay", label: "Approve & pay", primary: true }, { id: "later", label: "Not now", dismiss: true }],
	then: {
		pay: { doing: ["Paying Alder Supply"], reply: "Paid. Alder Supply gets $4,182.50 on Wednesday.", status: "Paid 3 invoices. $4,182.50.", file: { name: "Alder Supply payment confirmation.pdf", size: 96_000, detail: "1 page" } },
		later: { reply: "Okay. I'll ask again Thursday morning.", status: "3 invoices due Friday. Asking Thursday." },
	},
}

const statementsCard: Card = {
	title: "Read your card statements", tool: "cards.statements.read",
	fields: [{ label: "Account", value: "Business card ••4417" }, { label: "Months", value: "November" }],
	choices: [{ id: "once", label: "Allow once", primary: true }, { id: "always", label: "Always allow" }, { id: "skip", label: "Skip", dismiss: true }],
	then: {
		once: { doing: ["Reading November's statement", "Matching receipts"], reply: "Matched 13 receipts. One is missing a total: Harbor Café, November 21.", status: "13 coded, one missing a total." },
		always: { doing: ["Reading November's statement", "Matching receipts"], reply: "Matched 13 receipts. One is missing a total: Harbor Café, November 21. I'll read statements on my own from now on.", status: "13 coded, one missing a total." },
		skip: { reply: "Skipped. I'll code from the receipts alone and flag what doesn't match.", status: "Coding from receipts only." },
	},
}

export class Agents extends Context.Service<Agents, {
	/** every agent, newest activity first, live */
	readonly agents: Stream.Stream<ReadonlyArray<Agent>>
	/** one agent's conversation and computer, live */
	readonly session: (agent: string) => Stream.Stream<Session, AgentNotFound>
	readonly routines: (agent: string) => Stream.Stream<ReadonlyArray<Routine>>
	/** sends a message; `mentions` are the ids of other agents it names */
	readonly send: (agent: string, text: string, mentions: ReadonlyArray<string>) => Effect.Effect<void, AgentRefused | AgentNotFound>
	readonly stop: (agent: string) => Effect.Effect<void>
	readonly control: (agent: string, who: "person" | "agent") => Effect.Effect<void, AgentNotFound>
	/** answers a card waiting on the person */
	readonly answer: (agent: string, entry: string, choice: string) => Effect.Effect<void, AgentRefused>
	readonly markRead: (agent: string) => Effect.Effect<void>
	readonly create: (agent: { readonly name: string; readonly persona: Persona; readonly job?: string | undefined }) => Effect.Effect<Agent, AgentRefused>
	readonly createRoutine: (agent: string) => Effect.Effect<string>
	readonly saveRoutine: (agent: string, routine: string, fields: RoutineFields) => Effect.Effect<void, AgentRefused>
	readonly setRoutineActive: (agent: string, routine: string, active: boolean) => Effect.Effect<void, AgentRefused>
	readonly testRoutine: (agent: string, routine: string) => Effect.Effect<void, AgentRefused>
	readonly deleteRoutine: (agent: string, routine: string) => Effect.Effect<void>
	readonly memory: (agent: string) => Effect.Effect<ReadonlyArray<MemoryEntry>>
	readonly changeMemory: (agent: string, change: MemoryChange) => Effect.Effect<void, AgentRefused>
	readonly skills: (agent: string) => Effect.Effect<ReadonlyArray<Skill>>
	readonly changeSkill: (agent: string, change: SkillChange) => Effect.Effect<void>
}>()("bot-console/Agents") {
	/**
	 * An in-memory console of eleven agents with a short delay on every call. A message runs a script:
	 * the agent works on its computer step by step, then answers; some answers wait on a card (send
	 * this email, allow this, pay these), and Vendor Bills hands its screen to you to sign in.
	 */
	static readonly sample = Layer.effect(Agents, Effect.gen(function* () {
		const start = yield* Clock.currentTimeMillis
		const state = yield* SubscriptionRef.make<State>(seed(start))
		const runs = new Map<string, Fiber.Fiber<void, unknown>>()
		/** agents whose screen a person has taken since it asked */
		const tookOver = new Set<string>()
		/** what each card does next, by choice; the seeded inbox card is one */
		const follow = new Map<string, Card["then"]>([["i3", priyaCard.then]])
		let ids = 100
		const nextId = (prefix: string) => `${prefix}${++ids}`
		const now = Effect.map(Clock.currentTimeMillis, (ms) => new Date(ms).toISOString())
		const pause = (factor: number) => Effect.flatMap(Effect.service(SampleLatency), (ms) => (ms > 0 ? Effect.sleep(Duration.millis(ms * factor)) : Effect.void))

		const update = (f: (s: State) => State) => SubscriptionRef.update(state, f)
		const find = (agent: string) => Effect.flatMap(SubscriptionRef.get(state), (s) => {
			const found = s.agents.find((a) => a.id === agent)
			return found === undefined ? Effect.fail(new AgentNotFound({ agent })) : Effect.succeed(found)
		})
		const patchAgent = (agent: string, f: (a: Agent) => Agent) => update((s) => ({ ...s, agents: s.agents.map((a) => (a.id === agent ? f(a) : a)) }))
		const patchSession = (agent: string, f: (session: Session) => Session) =>
			update((s) => (s.sessions[agent] === undefined ? s : { ...s, sessions: { ...s.sessions, [agent]: f(s.sessions[agent]) } }))
		const append = (agent: string, entry: Entry) => patchSession(agent, (s) => ({ ...s, entries: [...s.entries, entry] }))
		const patchEntry = (agent: string, id: string, f: (entry: Entry) => Entry) =>
			patchSession(agent, (s) => ({ ...s, entries: s.entries.map((e) => (e.id === id ? f(e) : e)) }))
		const setScreen = (agent: string, screen: Partial<Screen>) => patchSession(agent, (s) => ({ ...s, screen: { ...s.screen, ...screen } }))
		const patchRoutines = (agent: string, f: (all: ReadonlyArray<Routine>) => ReadonlyArray<Routine>) =>
			update((s) => ({ ...s, routines: { ...s.routines, [agent]: f(s.routines[agent] ?? []) } }))
		/** the agent's latest line: its status in the list, unread unless the person is reading */
		const report = (agent: string, status: string, state: Agent["state"] = "done") => Effect.flatMap(now, (at) =>
			patchAgent(agent, (a) => ({ ...a, status, at, state, activity: undefined, unread: true })))

		/** A reply that shows the agent working through `doing`, then says `text`. */
		const work_ = (agent: string, reply: string, doing: ReadonlyArray<string>) => Effect.forEach(doing, (step) =>
			Effect.gen(function* () {
				yield* patchEntry(agent, reply, (e) => (e._tag === "Reply" ? { ...e, doing: step } : e))
				yield* patchAgent(agent, (a) => ({ ...a, state: "working", activity: step }))
				yield* pause(6)
			}), { discard: true })
		const say = (agent: string, reply: string, text: string, files: ReadonlyArray<AgentFile> = []) => Effect.flatMap(now, (at) =>
			patchEntry(agent, reply, (e) => (e._tag === "Reply" ? { ...e, at, text, status: "done", doing: undefined, files } : e)))
		const startReply = (agent: string) => Effect.gen(function* () {
			const id = nextId("reply-")
			yield* append(agent, { _tag: "Reply", id, text: "", at: yield* now, status: "working", files: [] })
			return id
		})
		const finish = (agent: string) => Effect.gen(function* () {
			yield* patchSession(agent, (s) => ({ ...s, running: false, screen: { ...s.screen, state: "idle" } }))
		})
		const card = (agent: string, spec: Card) => Effect.gen(function* () {
			const id = nextId("card-")
			follow.set(id, spec.then)
			yield* append(agent, { _tag: "Action", id, at: yield* now, state: { _tag: "Pending" }, title: spec.title, tool: spec.tool, fields: spec.fields, choices: spec.choices })
		})

		/** What an agent does with a message: a script of steps, events, cards and an answer. */
		const run = (agent: Agent, text: string, mentions: ReadonlyArray<string>) => Effect.gen(function* () {
			const job = work[agent.id]
			const s = yield* SubscriptionRef.get(state)
			yield* setScreen(agent.id, { state: "live" })
			yield* pause(3)
			const reply = yield* startReply(agent.id)

			// another agent named: ask it, and pass on its answer
			const other = s.agents.find((a) => mentions.includes(a.id) && a.id !== agent.id)
			if (other !== undefined) {
				yield* work_(agent.id, reply, [`Asking ${other.name}`])
				yield* say(agent.id, reply, `Asked ${other.name}. I'll pass on what they say.`)
				yield* append(agent.id, { _tag: "Event", id: nextId("event-"), at: yield* now, icon: "handoff", text: "Asked", subject: other.name, agent: other.id })
				yield* append(other.id, { _tag: "Event", id: nextId("event-"), at: yield* now, icon: "message", text: "Message from", subject: agent.name, agent: agent.id })
				yield* append(other.id, { _tag: "Person", id: nextId("msg-"), at: yield* now, text: text.replaceAll(`@${other.name}`, "").trim(), mentions: [] })
				yield* pause(8)
				const answer = work[other.id]?.answer ?? other.status
				yield* append(other.id, { _tag: "Reply", id: nextId("reply-"), at: yield* now, text: answer, status: "done", files: [] })
				yield* report(other.id, work[other.id]?.status ?? other.status)
				const relay = yield* startReply(agent.id)
				yield* say(agent.id, relay, `${other.name} says: ${answer}`)
				yield* report(agent.id, `${other.name} replied.`)
				return
			}

			// a schedule in the words: make a routine
			const schedule = scheduleFrom(text)
			if (schedule !== undefined && /\b(every|each|daily|weekdays?|mornings?)\b/iu.test(text)) {
				yield* work_(agent.id, reply, ["Setting up the routine"])
				const name = routineName(text)
				const id = nextId("routine-")
				yield* patchRoutines(agent.id, (all) => [...all, { id, name, instruction: text.trim(), schedules: [schedule], active: true, runs: [] }])
				yield* say(agent.id, reply, "Done.")
				yield* append(agent.id, { _tag: "Event", id: nextId("event-"), at: yield* now, icon: "routine", text: "Created routine", subject: name, routine: id })
				const after = yield* startReply(agent.id)
				yield* say(agent.id, after, `I'll do this ${schedule.charAt(0).toLowerCase()}${schedule.slice(1)}. Change it any time from the panel.`)
				yield* report(agent.id, `New routine: ${name}.`)
				return
			}

			const errandy = job !== undefined && !/\?\s*$/u.test(text) && job.topics.test(text)

			// paying a supplier: the portal wants a code from the person's phone, so hand the screen over and wait
			if (agent.id === "bills" && job !== undefined && errandy && /\b(pay|paying|invoices?|bills?)\b/iu.test(text)) {
				yield* work_(agent.id, reply, job.doing)
				yield* setScreen(agent.id, {
					control: "offered", note: "The portal wants the code sent to your phone. Take over to enter it; I'll wait.",
					page: { title: "Alder Supply · Sign in", lines: ["Enter the 6-digit code we sent to ••• 0417", "Code: ______"], highlight: 1 },
				})
				yield* say(agent.id, reply, "The supplier portal wants the code sent to your phone. Take over my screen to enter it, then hand it back.")
				yield* patchAgent(agent.id, (a) => ({ ...a, state: "waiting", activity: "Waiting for you to sign in" }))
				yield* report(agent.id, "Needs you to sign in.", "waiting")
				// on once the person has had the screen and handed it back, however fast they were
				yield* SubscriptionRef.changes(state).pipe(
					Stream.filter((st) => tookOver.has(agent.id) && st.sessions[agent.id]?.screen.control === "agent"),
					Stream.runHead,
				)
				tookOver.delete(agent.id)
				yield* setScreen(agent.id, { note: undefined, page: job.page, state: "live" })
				const next = yield* startReply(agent.id)
				yield* work_(agent.id, next, ["Reading the invoices"])
				yield* say(agent.id, next, job.answer)
				yield* card(agent.id, payCard)
				yield* report(agent.id, job.status, "waiting")
				return
			}

			// reading card statements needs the person's OK first
			if (agent.id === "receipts" && job !== undefined && errandy) {
				yield* work_(agent.id, reply, job.doing)
				yield* say(agent.id, reply, "I need to read your card statements to match these. Is that all right?")
				yield* card(agent.id, statementsCard)
				yield* report(agent.id, "Needs your OK to read statements.", "waiting")
				return
			}

			const response = respond(agent, text, job, s.agents.filter((a) => a.id !== agent.id).map((a) => ({ id: a.id, name: a.name, job: work[a.id] })))
			switch (response._tag) {
				case "Errand": {
					yield* setScreen(agent.id, { state: "live", url: response.url, page: response.page })
					yield* work_(agent.id, reply, response.doing)
					yield* say(agent.id, reply, response.answer)
					yield* card(agent.id, response.card)
					yield* report(agent.id, response.status, "waiting")
					return
				}
				case "Answer": {
					if (response.page !== undefined) yield* setScreen(agent.id, { state: "live", ...(response.url === undefined ? {} : { url: response.url }), page: response.page })
					yield* work_(agent.id, reply, response.doing)
					yield* say(agent.id, reply, response.answer)
					// the inbox's own work ends in a reply waiting to send
					if (agent.id === "inbox" && errandy) {
						yield* card(agent.id, priyaCard)
						yield* report(agent.id, response.status, "waiting")
						return
					}
					yield* report(agent.id, response.status)
					return
				}
				case "Clarify": {
					yield* say(agent.id, reply, response.answer)
					yield* report(agent.id, response.status)
					return
				}
			}
		}).pipe(
			Effect.ensuring(Effect.andThen(Effect.sync(() => runs.delete(agent.id)), finish(agent.id))),
		)

		/** What happens after the person answers a card: the card says, by choice. */
		const followUp = (agent: string, entry: string, choice: string) => Effect.gen(function* () {
			yield* patchSession(agent, (s) => ({ ...s, running: true }))
			const next = follow.get(entry)?.[choice]
			const reply = yield* startReply(agent)
			if (next === undefined) {
				yield* say(agent, reply, "Done.")
				yield* report(agent, "Done.")
				return
			}
			if (next.doing !== undefined) yield* work_(agent, reply, next.doing)
			yield* say(agent, reply, next.reply, next.file === undefined ? [] : [{ id: nextId("file-"), ...next.file }])
			yield* report(agent, next.status)
		}).pipe(Effect.ensuring(Effect.andThen(Effect.sync(() => runs.delete(agent)), finish(agent))))

		return Agents.of({
			agents: SubscriptionRef.changes(state).pipe(
				Stream.map((s) => s.agents),
				Stream.changes,
				Stream.map((all) => [...all].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))),
			),
			session: (agent) => Stream.unwrap(Effect.map(find(agent), () =>
				SubscriptionRef.changes(state).pipe(Stream.map((s) => s.sessions[agent]!), Stream.changes))),
			routines: (agent) => SubscriptionRef.changes(state).pipe(Stream.map((s) => s.routines[agent] ?? []), Stream.changes),
			send: (agent, text, mentions) => roundTrip(Effect.gen(function* () {
				const found = yield* find(agent)
				if (runs.has(agent)) return yield* new AgentRefused({ reason: `${found.name} is still working. Stop it or wait for the reply.` })
				const at = yield* now
				yield* append(agent, { _tag: "Person", id: nextId("msg-"), text, at, mentions: [...mentions] })
				yield* patchSession(agent, (s) => ({ ...s, running: true }))
				yield* patchAgent(agent, (a) => ({ ...a, at, state: "thinking", unread: false }))
				runs.set(agent, yield* Effect.forkDetach(run(found, text, mentions)))
			})),
			stop: (agent) => roundTrip(Effect.gen(function* () {
				const fiber = runs.get(agent)
				if (fiber !== undefined) yield* Fiber.interrupt(fiber)
				yield* patchSession(agent, (s) => ({
					...s, running: false,
					screen: { ...s.screen, state: "idle", control: s.screen.control === "offered" ? "agent" : s.screen.control, note: undefined },
					entries: s.entries.map((e) => (e._tag === "Reply" && e.status === "working" ? { ...e, status: "stopped", doing: undefined } : e)),
				}))
				yield* patchAgent(agent, (a) => ({ ...a, state: "done", activity: undefined }))
			})),
			control: (agent, who) => roundTrip(Effect.gen(function* () {
				const found = yield* find(agent)
				if (who === "person") tookOver.add(agent)
				yield* setScreen(agent, { control: who, state: "live" })
				yield* patchAgent(agent, (a) => ({ ...a, state: who === "person" ? "waiting" : runs.has(agent) ? "working" : a.state,
					activity: who === "person" ? `You have ${found.name}'s screen` : undefined }))
			})),
			answer: (agent, entry, choice) => roundTrip(Effect.gen(function* () {
				const s = yield* SubscriptionRef.get(state)
				const target = s.sessions[agent]?.entries.find((e) => e.id === entry)
				if (target === undefined || target._tag !== "Action") return yield* new AgentRefused({ reason: "This card is gone. It may have been answered elsewhere." })
				if (target.state._tag !== "Pending") return yield* new AgentRefused({ reason: "This was already answered." })
				if (runs.has(agent)) return yield* new AgentRefused({ reason: "Wait for the current reply to finish." })
				const at = yield* now
				yield* patchEntry(agent, entry, (e) => (e._tag === "Action" ? { ...e, state: { _tag: "Answered", choice, at, actor: { id: "ada", name: "Ada Okafor", kind: "person" } } } : e))
				// running before the work starts, so a watcher never sees the card answered and the agent idle
				yield* patchSession(agent, (s) => ({ ...s, running: true }))
				runs.set(agent, yield* Effect.forkDetach(followUp(agent, entry, choice)))
			})),
			markRead: (agent) => patchAgent(agent, (a) => (a.unread ? { ...a, unread: false } : a)),
			create: ({ name, persona, job }) => roundTrip(Effect.gen(function* () {
				const trimmed = name.trim()
				if (trimmed === "") return yield* new AgentRefused({ reason: "Give your agent a name." })
				const s = yield* SubscriptionRef.get(state)
				if (s.agents.some((a) => a.name.toLowerCase() === trimmed.toLowerCase())) return yield* new AgentRefused({ reason: `You already have an agent called ${trimmed}.` })
				const id = `${trimmed.toLowerCase().replace(/[^a-z0-9]+/gu, "-").replace(/^-|-$/gu, "") || "agent"}-${++ids}`
				const at = yield* now
				const agent: Agent = { id, name: trimmed, persona, status: job === undefined ? "Ready for its first job." : "Starting on its first job.", at, unread: false, state: "idle", pinned: false }
				yield* update((st) => ({
					...st,
					agents: [...st.agents, agent],
					sessions: { ...st.sessions, [id]: { agent: id, running: false, entries: [], screen: { state: "idle", control: "agent", page: { title: "New tab", lines: [] } } } },
				}))
				if (job !== undefined) {
					yield* append(id, { _tag: "Person", id: nextId("msg-"), text: job, at, mentions: [] })
					yield* patchSession(id, (st) => ({ ...st, running: true }))
					runs.set(id, yield* Effect.forkDetach(Effect.gen(function* () {
						const reply = yield* startReply(id)
						yield* work_(id, reply, ["Reading the job"])
						yield* say(id, reply, `Got it: ${job.charAt(0).toLowerCase()}${job.slice(1)} I'll check in here with what I find. Tell me anything I should know first.`)
						yield* report(id, "Job set. Checking in tomorrow.", "done")
					}).pipe(Effect.ensuring(Effect.andThen(Effect.sync(() => runs.delete(id)), finish(id))))))
				}
				return agent
			})),
			createRoutine: (agent) => roundTrip(Effect.gen(function* () {
				const id = nextId("routine-")
				yield* patchRoutines(agent, (all) => [...all, { id, name: "New routine", instruction: "", schedules: ["Every day at 9:00 AM"], active: false, runs: [] }])
				return id
			})),
			saveRoutine: (agent, routine, fields) => roundTrip(Effect.gen(function* () {
				if (fields.name.trim() === "") return yield* new AgentRefused({ reason: "Give the routine a name." })
				const bad = fields.schedules.find((s) => !/\d/u.test(s) && !/hour|morning|evening|night/iu.test(s))
				if (bad !== undefined) return yield* new AgentRefused({ reason: `“${bad}” needs a time, like “Every weekday at 9:00 AM”.` })
				yield* patchRoutines(agent, (all) => all.map((r) => (r.id === routine ? { ...r, ...fields, schedules: [...fields.schedules] } : r)))
			})),
			setRoutineActive: (agent, routine, active) => roundTrip(Effect.gen(function* () {
				const r = ((yield* SubscriptionRef.get(state)).routines[agent] ?? []).find((x) => x.id === routine)
				if (active && r !== undefined && r.instruction.trim() === "") return yield* new AgentRefused({ reason: "Write an instruction before you turn it on." })
				yield* patchRoutines(agent, (all) => all.map((x) => (x.id === routine ? { ...x, active } : x)))
			})),
			testRoutine: (agent, routine) => roundTrip(Effect.gen(function* () {
				const r = ((yield* SubscriptionRef.get(state)).routines[agent] ?? []).find((x) => x.id === routine)
				if (r === undefined) return yield* new AgentRefused({ reason: "This routine is gone." })
				if (r.instruction.trim() === "") return yield* new AgentRefused({ reason: "Write an instruction first." })
				const id = nextId("run-")
				const at = yield* now
				yield* patchRoutines(agent, (all) => all.map((x) => (x.id === routine ? { ...x, runs: [{ id, at, status: "running" as const }, ...x.runs] } : x)))
				yield* Effect.forkDetach(Effect.gen(function* () {
					yield* pause(8)
					yield* patchRoutines(agent, (all) => all.map((x) => (x.id === routine ? { ...x, runs: x.runs.map((run) => (run.id === id ? { ...run, status: "succeeded" as const } : run)) } : x)))
					yield* append(agent, { _tag: "Event", id: nextId("event-"), at: yield* now, icon: "routine", text: "Test run", subject: r.name, routine })
					const reply = nextId("reply-")
					yield* append(agent, { _tag: "Reply", id: reply, at: yield* now, text: work[agent]?.answer ?? "Test run done.", status: "done", files: [] })
					yield* report(agent, `Test run of ${r.name} done.`)
				}))
			})),
			deleteRoutine: (agent, routine) => roundTrip(patchRoutines(agent, (all) => all.filter((r) => r.id !== routine))),
			memory: (agent) => roundTrip(Effect.map(SubscriptionRef.get(state), (s) => s.memory[agent] ?? [])),
			changeMemory: (agent, change) => roundTrip(Effect.gen(function* () {
				if (change._tag === "Correct" && change.text.trim() === "") return yield* new AgentRefused({ reason: "A memory can't be empty. Forget it instead." })
				yield* update((s) => {
					const all = s.memory[agent] ?? []
					const next = change._tag === "Reset" ? []
						: change._tag === "Forget" ? all.filter((e) => e.id !== change.entry)
						: all.map((e) => (e.id !== change.entry ? e : change._tag === "Approve" ? { ...e, state: "remembered" as const } : { ...e, text: change.text.trim() }))
					return { ...s, memory: { ...s.memory, [agent]: next } }
				})
			})),
			skills: (agent) => roundTrip(Effect.map(SubscriptionRef.get(state), (s) => s.skills[agent] ?? [])),
			changeSkill: (agent, change) => roundTrip(update((s) => {
				const all = s.skills[agent] ?? []
				const next = change._tag === "Delete" ? all.filter((k) => k.id !== change.skill)
					: all.map((k) => (k.id !== change.skill ? k : change._tag === "Accept" ? { ...k, draft: false, enabled: true } : { ...k, enabled: change.on }))
				return { ...s, skills: { ...s.skills, [agent]: next } }
			})),
		})
	}))
}

/** A routine's name from the request that made it: "Brief me on the pipeline every weekday at 9" is "Brief me on the pipeline". */
export const routineName = (text: string) => {
	const head = text.split(/\b(?:every|each|daily|on weekdays|at \d)/iu)[0]!.replace(/[,.;:!?\s]+$/u, "").replace(/^(please|can you|could you)\s+/iu, "").trim()
	const name = head === "" ? "New routine" : head.charAt(0).toUpperCase() + head.slice(1)
	return name.length > 40 ? `${name.slice(0, 39).trimEnd()}…` : name
}

/** The implementation the app runs. Swap in your backend's Layer here. */
export const AgentsLive = Agents.sample
