import { Clock, Context, Duration, Effect, Fiber, Layer, Stream, SubscriptionRef } from "effect"
import { SampleLatency, roundTrip } from "../../shared/sample.ts"
import { engineer, failing, owner, type Session, SessionNotFound, SessionRefused } from "../domain/Session.ts"
import { newPlan, previewFor, reminderFix, seedSessions, taskEdit } from "./seed.ts"

// Every read and write the coding agent makes goes through this service: your runner (a sandbox,
// a CI worker, a hosted agent API) behind one interface. Sessions are live: `list` and `watch`
// stream every change, so the timeline, plan and panes move as the agent works. To use your
// backend, implement `Sessions` and point `SessionsLive` at your Layer.

/** The agent restates the task as its plan, in one sentence, before it starts. */
const planOf = (repo: string, title: string) => {
	const { file, test } = taskEdit(repo, title)
	const ask = title.charAt(0).toLowerCase() + title.slice(1)
	return `I’ll ${ask} in ${file.path}, cover it in ${test.path}, and ask before I run the tests.`
}

export interface SessionsShape {
	/** every session, newest first, and again after each change */
	readonly list: Stream.Stream<ReadonlyArray<Session>>
	/** one session, and again after each change */
	readonly watch: (id: string) => Stream.Stream<Session, SessionNotFound>
	/** starts the agent on a task; it works on in the background */
	readonly start: (task: { readonly repo: string; readonly task: string }) => Effect.Effect<Session, SessionRefused>
	/** a person's answer to the action the agent is waiting on */
	readonly answerGate: (answer: { readonly id: string; readonly gate: string; readonly approve: boolean }) => Effect.Effect<Session, SessionRefused | SessionNotFound>
	/** asks the agent to fix the failing tests, or records approval of one exact revision */
	readonly review: (review: { readonly id: string; readonly revision: number; readonly action: "fix" | "approve" }) => Effect.Effect<Session, SessionRefused | SessionNotFound>
	/** a note from a person in the session's conversation */
	readonly note: (note: { readonly id: string; readonly text: string }) => Effect.Effect<Session, SessionNotFound>
	/** a person's edit to a file in the session's working copy */
	readonly saveFile: (edit: { readonly id: string; readonly path: string; readonly value: string }) => Effect.Effect<Session, SessionRefused | SessionNotFound>
	/** stops the agent where it is; a note picks the work back up */
	readonly stop: (id: string) => Effect.Effect<Session, SessionRefused | SessionNotFound>
	/** marks the session's pull request ready and asks for review */
	readonly requestReview: (id: string) => Effect.Effect<Session, SessionRefused | SessionNotFound>
}

export class Sessions extends Context.Service<Sessions, SessionsShape>()("coding-agent/Sessions") {
	/**
	 * An in-memory runner with three sample sessions. It pretends to work: a new session reads code,
	 * edits a file, then waits for approval before it runs the tests and opens a pull request. Its
	 * steps take a few times the sample latency, so tests with no latency finish at once.
	 */
	static readonly sample = Layer.effect(Sessions, Effect.gen(function* () {
		const ref = yield* SubscriptionRef.make<ReadonlyArray<Session>>(seedSessions)
		const scope = yield* Effect.scope
		const next = { value: 1 }
		const now = Effect.map(Clock.currentTimeMillis, (ms) => new Date(ms).toISOString())
		const pace = Effect.flatMap(Effect.service(SampleLatency), (ms) => (ms > 0 ? Effect.sleep(Duration.millis(ms * 6)) : Effect.void))
		const find = (id: string) => Effect.flatMap(SubscriptionRef.get(ref), (all) => {
			const session = all.find((s) => s.id === id)
			return session === undefined ? Effect.fail(new SessionNotFound({ id })) : Effect.succeed(session)
		})
		const change = (id: string, f: (session: Session, at: string) => Session) => Effect.gen(function* () {
			const at = yield* now
			yield* SubscriptionRef.update(ref, (all) => all.map((s) => (s.id === id ? f(s, at) : s)))
			return yield* find(id)
		})
		const say = (body: string, at: string, id: string) => ({ id, actor: engineer, at, body })
		const tick = (session: Session, done: number) => session.plan.map((item, i) => ({ ...item, status: i < done ? "done" as const : i === done ? "in-progress" as const : "not-started" as const }))
		// each session's work in progress, so Stop can interrupt it
		const working = new Map<string, Fiber.Fiber<void>>()
		const background = <A, E>(effect: Effect.Effect<A, E>, id?: string) => Effect.flatMap(Effect.forkIn(Effect.asVoid(Effect.ignore(effect)), scope), (fiber) =>
			Effect.sync(() => { if (id !== undefined) working.set(id, fiber) }))

		/** After an approved gate: run the tests it asked for, open a draft pull request, wait for review. */
		const finish = (id: string) => Effect.gen(function* () {
			yield* pace
			yield* change(id, (s) => {
				const tests = s.tests.length > 0 ? s.tests : [{ title: s.title, passed: true, detail: "The new test passes with the change." }, { title: "Existing suite", passed: true, detail: "Nothing else changed: 41 tests." }]
				const summary = `${tests.filter((t) => t.passed).length} passed · ${tests.filter((t) => !t.passed).length} failed`
				return {
					...s,
					tests,
					steps: s.steps.map((step) => (step.status === "waiting" || step.status === "running" ? { ...step, status: "succeeded" as const, duration: "2.6s", result: summary } : step)),
					plan: tick(s, s.plan.length - 1),
					terminal: [...s.terminal, { id: `run-${s.terminal.length}`, cwd: `~/work/${s.repo.split("/")[1]}`, command: s.gate?.command ?? "bun test", exitCode: 0,
						output: [{ text: `${tests.map((t) => `${t.passed ? "✓" : "✗"} ${t.title}`).join("\n")}\n\n${summary}` }] }],
				}
			})
			yield* pace
			yield* change(id, (s, at) => ({
				...s,
				state: "review",
				revision: Math.max(1, s.revision),
				plan: tick(s, s.plan.length),
				steps: [...s.steps, { id: `pr-${s.steps.length}`, title: `Opened draft pull request #${490 + next.value}`, status: "succeeded" as const, duration: "1.0s" }],
				pullRequest: { number: 490 + next.value, title: s.title, state: "draft", review: "none",
					checks: [{ name: "Typecheck", status: "passed" }, { name: "Unit tests", status: "passed" }, { name: "Lint", status: "passed" }] },
				preview: s.preview ?? previewFor(s.repo, s.title),
				messages: [...s.messages, say("The tests pass and the draft pull request is open. Review the changes when you’re ready.", at, `done-${s.messages.length}`)],
			}))
		})

		/** A new session's first steps: read, edit, then ask before running anything. */
		const begin = (id: string) => Effect.gen(function* () {
			yield* pace
			yield* change(id, (s, at) => {
				const { read } = taskEdit(s.repo, s.title)
				return {
					...s,
					plan: tick(s, 1),
					// what it read opens in the editor, unchanged, beside what it changes later
					files: read.map((f) => ({ path: f.path, before: f.text, after: f.text })),
					steps: [...s.steps, { id: "read", title: `Read ${read.length} ${read.length === 1 ? "file" : "files"}`, status: "succeeded" as const, duration: "0.8s", result: read.map((f) => f.path).join("\n") }],
					messages: [...s.messages, say(`It lives in ${read[0]?.path ?? "the source"}. Making the change now.`, at, "read")],
				}
			})
			yield* pace
			yield* change(id, (s, at) => {
				const { file, test } = taskEdit(s.repo, s.title)
				return {
				...s,
				state: "waiting",
				plan: tick(s, 2),
				files: [...s.files.filter((f) => f.path !== file.path), file, test],
				changed: [...s.changed, file.path, test.path],
				steps: [...s.steps, { id: "edit", title: `Edited ${file.path}`, status: "succeeded" as const, duration: "2.2s" },
					{ id: "test-file", title: `Added ${test.path}`, status: "succeeded" as const, duration: "0.6s" },
					{ id: "run", title: "Run bun test", status: "waiting" as const, input: "bun test" }],
				gate: { id: `gate-${at}`, title: "Run the test suite", tool: "shell.run", command: "bun test", reason: "Runs the tests in the session’s sandbox.", state: "pending" },
				messages: [...s.messages, say("The change is in, with a test. May I run the test suite?", at, "ask")],
				}
			})
		})

		/** A request on a finished revision: the agent says what it'll do, revises, retests, and waits for review again. */
		const revise = (id: string, text: string) => Effect.gen(function* () {
			yield* pace
			yield* change(id, (s) => ({ ...s, steps: [...s.steps, { id: `revise-${s.steps.length}`, title: "Revising the change", status: "running" as const, input: text }] }))
			yield* pace
			yield* change(id, (s, at) => {
				const target = s.changed.find((path) => !path.startsWith("test/")) ?? s.changed[0]
				const files = s.files.map((f) => (f.path === target ? { ...f, after: `${f.after.trimEnd()}\n\n// Revision ${s.revision + 1}: ${text.split("\n")[0]?.slice(0, 80) ?? ""}\n` } : f))
				return {
					...s, state: "review", revision: s.revision + 1, files,
					steps: s.steps.map((step) => (step.status === "running" ? { ...step, status: "succeeded" as const, duration: "3.1s", ...(target === undefined ? {} : { result: `Edited ${target}` }) } : step)),
					terminal: [...s.terminal, { id: `revise-${s.terminal.length}`, cwd: `~/work/${s.repo.split("/")[1]}`, command: "bun test", exitCode: 0,
						output: [{ text: `${s.tests.map((t) => `✓ ${t.title}`).join("\n")}\n\n${s.tests.length} passed · 0 failed` }] }],
					tests: s.tests.map((t) => ({ ...t, passed: true })),
					pullRequest: s.pullRequest === null ? null : { ...s.pullRequest, review: s.pullRequest.review === "approved" ? "none" : s.pullRequest.review },
					messages: [...s.messages, say(`Done in revision ${s.revision + 1}${target === undefined ? "" : `: ${target}`}. The tests still pass.`, at, `revised-${s.messages.length}`)],
				}
			})
		})

		return Sessions.of({
			list: Stream.unwrap(roundTrip(Effect.succeed(SubscriptionRef.changes(ref)))),
			watch: (id) => Stream.unwrap(roundTrip(Effect.as(find(id), SubscriptionRef.changes(ref)))).pipe(
				Stream.mapEffect((all) => {
					const session = all.find((s) => s.id === id)
					return session === undefined ? Effect.fail(new SessionNotFound({ id })) : Effect.succeed(session)
				}),
			),
			start: ({ repo, task }) => roundTrip(Effect.gen(function* () {
				const text = task.trim()
				if (repo.trim() === "") return yield* new SessionRefused({ reason: "Choose a repository." })
				if (text === "") return yield* new SessionRefused({ reason: "Describe the change you want." })
				const at = yield* now
				const n = next.value++
				const title = (text.split("\n")[0] ?? text).slice(0, 72)
				const session: Session = {
					id: `session-${n}`, title, repo, branch: `agent/session-${n}`, base: "main", revision: 0, state: "working", startedAt: at,
					messages: [{ id: "task", actor: owner, at, body: text }, say(planOf(repo, title), at, "ack")],
					plan: newPlan(), steps: [], gate: null, files: [], changed: [], tests: [], terminal: [], pullRequest: null, preview: null,
				}
				yield* SubscriptionRef.update(ref, (all) => [session, ...all])
				yield* background(begin(session.id), session.id)
				return session
			})),
			answerGate: ({ id, gate, approve }) => roundTrip(Effect.gen(function* () {
				const session = yield* find(id)
				if (session.gate?.id !== gate || session.gate.state !== "pending") return yield* new SessionRefused({ reason: "The agent isn’t waiting on this anymore." })
				if (!approve) {
					return yield* change(id, (s, at) => ({
						...s, state: "review", gate: s.gate === null ? null : { ...s.gate, state: "denied", answeredAt: at },
						steps: s.steps.map((step) => (step.status === "waiting" ? { ...step, status: "refused" as const } : step)),
						messages: [...s.messages, say("I won’t run it. Tell me what to do instead.", at, `deny-${s.messages.length}`)],
					}))
				}
				const updated = yield* change(id, (s, at) => ({
					...s, state: "working", gate: s.gate === null ? null : { ...s.gate, state: "approved", answeredAt: at },
					steps: s.steps.map((step) => (step.status === "waiting" ? { ...step, status: "running" as const } : step)),
				}))
				yield* background(finish(id), id)
				return updated
			})),
			review: ({ id, revision, action }) => roundTrip(Effect.gen(function* () {
				const session = yield* find(id)
				if (session.revision !== revision) return yield* new SessionRefused({ reason: `Revision ${revision} is no longer current.` })
				if (session.state !== "review") return yield* new SessionRefused({ reason: "The agent is still working on this session." })
				if (action === "approve") {
					if (failing(session) > 0) return yield* new SessionRefused({ reason: "Fix the failing tests before approving." })
					const approving = yield* change(id, (s) => ({ ...s, state: "approving" }))
					yield* background(Effect.andThen(pace, change(id, (s) => ({
						...s, state: "approved",
						pullRequest: s.pullRequest === null ? null : { ...s.pullRequest, state: "open", review: "approved" },
					}))))
					return approving
				}
				if (failing(session) === 0) return yield* new SessionRefused({ reason: "Every test passes; there’s nothing to fix." })
				if (session.id !== "reminders") return yield* new SessionRefused({ reason: "The sample runner has no fix for this session." })
				const fixing = yield* change(id, (s, at) => ({
					...s, state: "fixing",
					messages: [...s.messages, { id: `ask-fix-${s.messages.length}`, actor: owner, at, body: "Please fix the failing test." }],
					steps: [...s.steps, { id: `fix-${s.steps.length}`, title: "Fixing the retry key", status: "running" as const }],
				}))
				yield* background(Effect.gen(function* () {
					yield* pace
					yield* pace
					yield* change(id, (s, at) => ({
						...s, state: "review", revision: s.revision + 1,
						files: s.files.map((f) => (f.path === reminderFix.file.path ? reminderFix.file : f)),
						tests: reminderFix.tests,
						terminal: [...s.terminal, reminderFix.terminal],
						steps: s.steps.map((step) => (step.status === "running" ? { ...step, status: "succeeded" as const, duration: "4.8s", result: "3 passed · 0 failed" } : step)),
						pullRequest: s.pullRequest === null ? null : { ...s.pullRequest, checks: s.pullRequest.checks.map((c) => ({ ...c, status: "passed" as const })) },
						messages: [...s.messages, say("The key now comes from the reminder, so a retry reuses it. All three tests pass. The revised patch is ready to review.", at, `fixed-${s.messages.length}`)],
					}))
				}))
				return fixing
			})),
			note: ({ id, text }) => roundTrip(Effect.gen(function* () {
				const session = yield* find(id)
				// a note on a finished revision is a request: the agent revises; mid-work it's kept for later
				const revising = (session.state === "review" || session.state === "stopped") && session.pullRequest !== null
				const restarting = session.state === "stopped" && session.pullRequest === null
				const updated = yield* change(id, (s, at) => ({
					...s,
					state: revising ? "fixing" : restarting ? "working" : s.state,
					messages: [...s.messages, { id: `note-${s.messages.length}`, actor: owner, at, body: text },
						say(revising ? "On it. I’ll make that change and run the tests again."
							: restarting ? "Picking it back up from the start, with your note."
							: s.state === "approved" ? "This revision is approved. Start a new session for further changes."
							: "Noted. I’ll fold that in before I open the pull request.", at, `reply-${s.messages.length}`)],
				}))
				if (revising) yield* background(revise(id, text), id)
				if (restarting) {
					yield* change(id, (s) => ({ ...s, plan: newPlan(), steps: [], files: [], changed: [], tests: [], gate: null }))
					yield* background(begin(id), id)
				}
				return updated
			})),
			saveFile: ({ id, path, value }) => roundTrip(Effect.gen(function* () {
				const session = yield* find(id)
				if (session.state === "approved") return yield* new SessionRefused({ reason: "This revision is approved. Start a new session to change it." })
				if (!session.files.some((f) => f.path === path)) return yield* new SessionRefused({ reason: `${path} isn’t in this working copy.` })
				return yield* change(id, (s) => ({
					...s,
					files: s.files.map((f) => (f.path === path ? { ...f, after: value } : f)),
					changed: s.changed.includes(path) ? s.changed : [...s.changed, path],
				}))
			})),
			stop: (id) => roundTrip(Effect.gen(function* () {
				const session = yield* find(id)
				if (session.state !== "working" && session.state !== "fixing") return yield* new SessionRefused({ reason: "The agent isn’t working on this right now." })
				const fiber = working.get(id)
				if (fiber !== undefined) yield* Fiber.interrupt(fiber)
				working.delete(id)
				return yield* change(id, (s, at) => ({
					...s, state: "stopped",
					steps: s.steps.map((step) => (step.status === "running" || step.status === "queued" ? { ...step, status: "stopped" as const } : step)),
					plan: s.plan.map((item) => (item.status === "in-progress" ? { ...item, status: "not-started" as const } : item)),
					messages: [...s.messages, say("Stopped. Nothing else runs until you send a note.", at, `stopped-${s.messages.length}`)],
				}))
			})),
			requestReview: (id) => roundTrip(Effect.gen(function* () {
				const session = yield* find(id)
				if (session.pullRequest === null) return yield* new SessionRefused({ reason: "This session has no pull request yet." })
				return yield* change(id, (s) => ({
					...s, pullRequest: s.pullRequest === null ? null : { ...s.pullRequest, state: s.pullRequest.state === "draft" ? "open" : s.pullRequest.state, review: "requested" },
				}))
			})),
		})
	}))
}

/** The implementation the app runs. Swap in your runner's Layer here. */
export const SessionsLive = Sessions.sample
