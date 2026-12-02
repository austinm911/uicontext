import { Clock, Context, Duration, Effect, Layer, Stream, SubscriptionRef } from "effect"
import { roundTrip, SampleLatency } from "../../shared/sample.ts"
import { AssistantRefused, type Entry, type Overview, type Task, TaskNotFound, type Thread } from "../domain/Assistant.ts"
import { alderScript, type Script, scriptFor, seed, type State, titleFor } from "./seed.ts"

// Every read and write the personal assistant makes goes through this service. Queries and
// Commands capture it; no page names it. To run real assistants, implement `Assistants` over your
// agent runtime and point `AssistantsLive` at it. `overview` and `thread` are streams: push each plan
// tick, page and file as it happens and the sidebar, thread and browser follow.

export class Assistants extends Context.Service<Assistants, {
	readonly overview: Stream.Stream<Overview>
	/** a task's thread, browser and files, live */
	readonly thread: (task: string) => Stream.Stream<Thread, TaskNotFound>
	readonly create: (assistant: string, text: string) => Effect.Effect<Task, AssistantRefused>
	/** a follow-up message on a task */
	readonly send: (task: string, text: string) => Effect.Effect<void, AssistantRefused>
	readonly answer: (task: string, entry: string, choice: string) => Effect.Effect<void, AssistantRefused>
	readonly star: (assistant: string, on: boolean) => Effect.Effect<void>
	readonly flag: (task: string, on: boolean) => Effect.Effect<void>
	readonly markRead: (task: string) => Effect.Effect<void>
	readonly selectTab: (task: string, tab: string) => Effect.Effect<void>
	readonly closeTab: (task: string, tab: string) => Effect.Effect<void>
}>()("personal-assistant/Assistants") {
	/**
	 * An in-memory workspace with a short delay on every call. A task runs its script: the plan ticks
	 * step by step while the browser moves between pages and files arrive, then the outcome, and an
	 * approval where the work has outside impact.
	 */
	static readonly sample = Layer.effect(Assistants, Effect.gen(function* () {
		const start = yield* Clock.currentTimeMillis
		const state = yield* SubscriptionRef.make<State>(seed(start))
		const scripts = new Map<string, Script>([["alder-4410", alderScript]])
		const running = new Set<string>()
		let ids = 100
		const nextId = (prefix: string) => `${prefix}${++ids}`
		const now = Effect.map(Clock.currentTimeMillis, (ms) => new Date(ms).toISOString())
		const pause = (factor: number) => Effect.flatMap(Effect.service(SampleLatency), (ms) => (ms > 0 ? Effect.sleep(Duration.millis(ms * factor)) : Effect.void))

		const update = (f: (s: State) => State) => SubscriptionRef.update(state, f)
		const patchThread = (task: string, f: (t: Thread) => Thread) =>
			update((s) => (s.threads[task] === undefined ? s : { ...s, threads: { ...s.threads, [task]: f(s.threads[task]) } }))
		const patchTask = (task: string, f: (t: Task) => Task) => update((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === task ? f(t) : t)) }))
		const append = (task: string, entry: Entry) => patchThread(task, (t) => ({ ...t, entries: [...t.entries, entry] }))
		const touch = (task: string, fields: Partial<Task>) => Effect.flatMap(now, (at) => patchTask(task, (t) => ({ ...t, at, ...fields })))
		const patchPlan = (task: string, f: (plan: Extract<Entry, { _tag: "Plan" }>) => Extract<Entry, { _tag: "Plan" }>) =>
			patchThread(task, (t) => ({ ...t, entries: t.entries.map((e) => (e._tag === "Plan" ? f(e) : e)) }))

		/** Works through the plan from its first unfinished step: tick, browse, collect, then report. */
		const run = (task: string) => Effect.gen(function* () {
			const script = scripts.get(task)
			if (script === undefined) return
			const thread = (yield* SubscriptionRef.get(state)).threads[task]
			const plan = thread?.entries.find((e): e is Extract<Entry, { _tag: "Plan" }> => e._tag === "Plan")
			const from = plan === undefined ? 0 : Math.max(0, plan.items.findIndex((i) => i.status !== "done"))
			yield* touch(task, { state: "working" })
			for (let index = from; index < script.steps.length; index++) {
				const step = script.steps[index]!
				yield* patchPlan(task, (p) => ({ ...p, working: step.working, items: p.items.map((item, i) => ({ ...item, status: i < index ? "done" : i === index ? "in-progress" : "not-started" })) }))
				if (step.tab !== undefined) {
					const tab = step.tab
					yield* patchThread(task, (t) => ({ ...t, active: tab.id, tabs: t.tabs.some((x) => x.id === tab.id) ? t.tabs : [...t.tabs, tab] }))
				}
				yield* pause(14)
				if (step.file !== undefined) {
					const file = { id: nextId("file-"), ...step.file }
					yield* patchThread(task, (t) => ({ ...t, files: t.files.some((f) => f.name === file.name) ? t.files : [file, ...t.files] }))
				}
				yield* patchPlan(task, (p) => ({ ...p, items: p.items.map((item, i) => (i === index ? { ...item, status: "done" } : item)) }))
			}
			yield* patchPlan(task, (p) => ({ ...p, working: undefined }))
			yield* pause(2)
			yield* append(task, { _tag: "Outcome", id: nextId("outcome-"), at: yield* now, ...script.outcome })
			if (script.ask !== undefined) {
				yield* append(task, {
					_tag: "Ask", id: nextId("ask-"), at: yield* now, title: script.ask.title, tool: script.ask.tool, fields: script.ask.fields,
					choices: [{ id: "approve", label: script.ask.approve, primary: true }, { id: "later", label: "Not now", dismiss: true }], state: { _tag: "Pending" },
				})
				yield* touch(task, { state: "waiting", unread: true })
			} else {
				yield* touch(task, { state: "done", unread: true })
			}
		}).pipe(Effect.ensuring(Effect.andThen(patchThread(task, (t) => ({ ...t, running: false })), Effect.sync(() => running.delete(task)))))

		const startRun = (task: string) => Effect.gen(function* () {
			if (running.has(task)) return
			running.add(task)
			yield* patchThread(task, (t) => ({ ...t, running: true }))
			yield* Effect.forkDetach(run(task))
		})

		return Assistants.of({
			overview: SubscriptionRef.changes(state).pipe(
				Stream.map((s): Overview => ({ workspaces: s.workspaces, assistants: s.assistants, tasks: s.tasks })),
				Stream.changesWith((a, b) => a.assistants === b.assistants && a.tasks === b.tasks),
				Stream.map((o) => ({ ...o, tasks: [...o.tasks].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)) })),
			),
			thread: (task) => Stream.unwrap(Effect.gen(function* () {
				const s = yield* SubscriptionRef.get(state)
				const found = s.threads[task]
				if (found === undefined) return yield* new TaskNotFound({ task })
				// a task left mid-run picks up where it was once someone looks at it
				if (found.running && !running.has(task)) yield* startRun(task)
				return SubscriptionRef.changes(state).pipe(Stream.map((st) => st.threads[task]!), Stream.changes)
			})),
			create: (assistant, text) => roundTrip(Effect.gen(function* () {
				const s = yield* SubscriptionRef.get(state)
				if (text.trim() === "") return yield* new AssistantRefused({ reason: "Say what you need done." })
				if (!s.assistants.some((a) => a.id === assistant)) return yield* new AssistantRefused({ reason: "Pick an assistant." })
				const at = yield* now
				const id = nextId("task-")
				const script = scriptFor(assistant, text)
				scripts.set(id, script)
				const task: Task = { id, assistant, title: titleFor(text), at, unread: false, routine: false, flagged: false, state: "thinking" }
				yield* update((st) => ({
					...st,
					tasks: [...st.tasks, task],
					threads: { ...st.threads, [id]: { task: id, running: false, active: null, tabs: [], files: [], entries: [{ _tag: "Person", id: nextId("msg-"), at, text: text.trim() }] } },
				}))
				yield* Effect.forkDetach(Effect.gen(function* () {
					yield* pause(4)
					yield* append(id, { _tag: "Plan", id: nextId("plan-"), at: yield* now, text: script.restate, items: script.steps.map((step, i) => ({ id: `p${i}`, label: step.label, status: "not-started" })) })
					yield* startRun(id)
				}))
				return task
			})),
			send: (task, text) => roundTrip(Effect.gen(function* () {
				if (text.trim() === "") return yield* new AssistantRefused({ reason: "Write something first." })
				if (running.has(task)) return yield* new AssistantRefused({ reason: "Wait until this step is done, or I'll lose my place." })
				yield* append(task, { _tag: "Person", id: nextId("msg-"), at: yield* now, text: text.trim() })
				yield* touch(task, {})
				yield* Effect.forkDetach(Effect.gen(function* () {
					yield* pause(5)
					yield* append(task, { _tag: "Reply", id: nextId("reply-"), at: yield* now, text: "Noted. I'll keep that in mind for this task." })
				}))
			})),
			answer: (task, entry, choice) => roundTrip(Effect.gen(function* () {
				const thread = (yield* SubscriptionRef.get(state)).threads[task]
				const ask = thread?.entries.find((e) => e.id === entry)
				if (ask === undefined || ask._tag !== "Ask") return yield* new AssistantRefused({ reason: "This request is gone." })
				if (ask.state._tag !== "Pending") return yield* new AssistantRefused({ reason: "This was already answered." })
				const at = yield* now
				yield* patchThread(task, (t) => ({ ...t, entries: t.entries.map((e) => (e.id === entry && e._tag === "Ask"
					? { ...e, state: { _tag: "Answered", choice, at, actor: { id: "ada", name: "Ada Okafor", kind: "person" } } }
					: e)) }))
				const script = scripts.get(task)
				yield* Effect.forkDetach(Effect.gen(function* () {
					yield* pause(4)
					if (choice !== "approve" || script === undefined) {
						yield* append(task, { _tag: "Reply", id: nextId("reply-"), at: yield* now, text: "Okay, I've left it. Ask me again when you're ready." })
						yield* touch(task, { state: "idle" })
						return
					}
					// the evidence follows the outcome: the page that shows it is updated and brought to the front
					const after = script.done.tab
					if (after !== undefined) {
						yield* patchThread(task, (t) => ({
							...t, active: after.id,
							tabs: t.tabs.some((x) => x.id === after.id) ? t.tabs.map((x) => (x.id === after.id ? after : x)) : [...t.tabs, after],
						}))
					}
					yield* append(task, { _tag: "Outcome", id: nextId("outcome-"), at: yield* now, title: script.done.title, lines: script.done.lines })
					if (script.done.reply !== "") yield* append(task, { _tag: "Reply", id: nextId("reply-"), at: yield* now, text: script.done.reply })
					yield* touch(task, { state: "done", flagged: false })
				}))
			})),
			star: (assistant, on) => roundTrip(update((s) => ({ ...s, assistants: s.assistants.map((a) => (a.id === assistant ? { ...a, starred: on } : a)) }))),
			flag: (task, on) => roundTrip(patchTask(task, (t) => ({ ...t, flagged: on }))),
			markRead: (task) => patchTask(task, (t) => (t.unread ? { ...t, unread: false } : t)),
			selectTab: (task, tab) => patchThread(task, (t) => ({ ...t, active: tab })),
			closeTab: (task, tab) => patchThread(task, (t) => {
				const index = t.tabs.findIndex((x) => x.id === tab)
				const tabs = t.tabs.filter((x) => x.id !== tab)
				return { ...t, tabs, active: t.active !== tab ? t.active : (tabs[Math.min(index, tabs.length - 1)]?.id ?? null) }
			}),
		})
	}))
}

/** The implementation the app runs. Swap in your backend's Layer here. */
export const AssistantsLive = Assistants.sample
