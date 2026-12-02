import { Clock, Context, Duration, Effect, Layer, Stream, SubscriptionRef } from "effect"
import { SampleLatency, roundTrip } from "../../shared/sample.ts"
import { engineer, failing, owner, type Session, SessionNotFound, SessionRefused } from "../domain/Session.ts"
import { newPlan, previewFor, reminderFix, seedSessions } from "./seed.ts"

// Every read and write the coding agent makes goes through this service: your runner (a sandbox,
// a CI worker, a hosted agent API) behind one interface. Sessions are live: `list` and `watch`
// stream every change, so the timeline, plan and panes move as the agent works. To use your
// backend, implement `Sessions` and point `SessionsLive` at your Layer.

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
		const background = <A, E>(effect: Effect.Effect<A, E>) => Effect.asVoid(Effect.forkIn(Effect.ignore(effect), scope))

		/** After an approved gate: run it, run the tests, open a draft pull request, wait for review. */
		const finish = (id: string) => Effect.gen(function* () {
			yield* pace
			yield* change(id, (s) => ({
				...s,
				steps: s.steps.map((step) => (step.status === "waiting" || step.status === "running" ? { ...step, status: "succeeded" as const, duration: "2.6s" } : step)),
				plan: tick(s, s.plan.length - 2),
				terminal: [...s.terminal, { id: `run-${s.terminal.length}`, cwd: `~/work/${s.repo.split("/")[1]}`, command: s.gate?.command ?? "bun test", exitCode: 0, output: [{ text: "Done." }] }],
			}))
			yield* pace
			yield* change(id, (s) => ({
				...s,
				tests: s.tests.length > 0 ? s.tests : [{ title: "Covers the new behavior", passed: true, detail: "The new test passes with the change." }, { title: "Existing suite", passed: true, detail: "Nothing else changed." }],
				terminal: [...s.terminal, { id: `test-${s.terminal.length}`, cwd: `~/work/${s.repo.split("/")[1]}`, command: "bun test", exitCode: 0, output: [{ text: "✓ Covers the new behavior\n✓ Existing suite\n2 passed · 0 failed" }] }],
				steps: [...s.steps, { id: `test-${s.steps.length}`, title: "Ran bun test", status: "succeeded" as const, duration: "1.9s", result: "2 passed · 0 failed" }],
				plan: tick(s, s.plan.length - 1),
			}))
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
			yield* change(id, (s, at) => ({
				...s,
				plan: tick(s, 1),
				steps: [...s.steps, { id: "read", title: "Read the code involved", status: "succeeded" as const, duration: "0.8s", result: "src/index.ts\nsrc/routes.ts" }],
				messages: [...s.messages, say("I found where this lives. Making the change now.", at, "read")],
			}))
			yield* pace
			yield* change(id, (s, at) => ({
				...s,
				state: "waiting",
				plan: tick(s, 2),
				files: [...s.files, { path: "src/change.ts", before: null, after: `// ${s.title}\nexport const enabled = true\n` }],
				changed: [...s.changed, "src/change.ts"],
				steps: [...s.steps, { id: "edit", title: "Edited src/change.ts", status: "succeeded" as const, duration: "2.2s" },
					{ id: "run", title: "Run bun test", status: "waiting" as const, input: "bun test" }],
				gate: { id: `gate-${at}`, title: "Run the test suite", tool: "shell.run", command: "bun test", reason: "Runs the tests in the session’s sandbox.", state: "pending" },
				messages: [...s.messages, say("The change is in. May I run the test suite?", at, "ask")],
			}))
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
					messages: [{ id: "task", actor: owner, at, body: text }, say("On it. I’ll read the code first.", at, "ack")],
					plan: newPlan(), steps: [], gate: null, files: [], changed: [], tests: [], terminal: [], pullRequest: null, preview: null,
				}
				yield* SubscriptionRef.update(ref, (all) => [session, ...all])
				yield* background(begin(session.id))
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
				yield* background(finish(id))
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
			note: ({ id, text }) => roundTrip(change(id, (s, at) => ({
				...s, messages: [...s.messages, { id: `note-${s.messages.length}`, actor: owner, at, body: text }],
			}))),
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
