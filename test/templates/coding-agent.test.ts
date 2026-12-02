import { Effect, Layer, Stream } from "effect"
import { describe, expect, it } from "vitest"
import { CodingAgentRoute } from "../../src/templates/coding-agent/routes.ts"
import { Sessions } from "../../src/templates/coding-agent/services/Sessions.ts"
import { SampleLatency } from "../../src/templates/shared/sample.ts"

// The coding agent's sample runner: what a backend must do for the template to work, checked against
// the in-memory implementation (with no latency, its simulated work runs at once), and the routes.

const run = <A, E>(effect: Effect.Effect<A, E, Sessions>) =>
	Effect.runPromise(effect.pipe(Effect.provide(Sessions.sample), Effect.provide(Layer.succeed(SampleLatency, 0))))

const current = (sessions: typeof Sessions.Service, id: string) =>
	Stream.runHead(sessions.watch(id)).pipe(Effect.flatMap((found) => (found._tag === "Some" ? Effect.succeed(found.value) : Effect.die("no session"))))

/** Waits for the background work a command started to reach `done`. */
const until = (sessions: typeof Sessions.Service, id: string, done: (state: string) => boolean) =>
	Effect.gen(function* () {
		for (let i = 0; i < 200; i++) {
			const session = yield* current(sessions, id)
			if (done(session.state)) return session
			yield* Effect.sleep("5 millis")
		}
		return yield* Effect.die("the session never settled")
	})

describe("coding agent: sample Sessions service", () => {
	it("lists the seed sessions", () =>
		run(Effect.gen(function* () {
			const sessions = yield* Sessions
			const all = yield* Stream.runHead(sessions.list)
			expect(all._tag === "Some" && all.value.map((s) => s.id)).toEqual(["reminders", "audit", "search"])
		})))

	it("fails to watch a session that doesn't exist", () =>
		run(Effect.gen(function* () {
			const sessions = yield* Sessions
			const error = yield* Effect.flip(Stream.runHead(sessions.watch("nope")))
			expect(error._tag).toBe("SessionNotFound")
		})))

	it("starts a session that works until it asks to run the tests, then opens a pull request", () =>
		run(Effect.gen(function* () {
			const sessions = yield* Sessions
			expect((yield* Effect.flip(sessions.start({ repo: "fieldwork/billing", task: "  " })))._tag).toBe("SessionRefused")
			const started = yield* sessions.start({ repo: "fieldwork/billing", task: "Round invoices to cents" })
			expect(started).toMatchObject({ id: "session-1", title: "Round invoices to cents", state: "working" })
			const waiting = yield* until(sessions, started.id, (state) => state === "waiting")
			expect(waiting.gate).toMatchObject({ command: "bun test", state: "pending" })
			yield* sessions.answerGate({ id: started.id, gate: waiting.gate!.id, approve: true })
			const done = yield* until(sessions, started.id, (state) => state === "review")
			expect(done.pullRequest?.state).toBe("draft")
			expect(done.plan.every((item) => item.status === "done")).toBe(true)
			expect(done.tests.every((test) => test.passed)).toBe(true)
		})))

	it("stops when a person denies the gate", () =>
		run(Effect.gen(function* () {
			const sessions = yield* Sessions
			const denied = yield* sessions.answerGate({ id: "audit", gate: "gate-migrate", approve: false })
			expect(denied.gate?.state).toBe("denied")
			expect((yield* Effect.flip(sessions.answerGate({ id: "audit", gate: "gate-migrate", approve: true })))._tag).toBe("SessionRefused")
		})))

	it("fixes the failing test in a new revision, then approves only that revision", () =>
		run(Effect.gen(function* () {
			const sessions = yield* Sessions
			const refused = yield* Effect.flip(sessions.review({ id: "reminders", revision: 1, action: "approve" }))
			expect(refused).toMatchObject({ _tag: "SessionRefused", reason: "Fix the failing tests before approving." })
			yield* sessions.review({ id: "reminders", revision: 1, action: "fix" })
			const fixed = yield* until(sessions, "reminders", (state) => state === "review")
			expect(fixed.revision).toBe(2)
			expect(fixed.tests.every((test) => test.passed)).toBe(true)
			expect((yield* Effect.flip(sessions.review({ id: "reminders", revision: 1, action: "approve" })))._tag).toBe("SessionRefused")
			yield* sessions.review({ id: "reminders", revision: 2, action: "approve" })
			const approved = yield* until(sessions, "reminders", (state) => state === "approved")
			expect(approved.pullRequest).toMatchObject({ state: "open", review: "approved" })
		})))

	it("saves a file edit, notes and review requests", () =>
		run(Effect.gen(function* () {
			const sessions = yield* Sessions
			const saved = yield* sessions.saveFile({ id: "search", path: "test/search.test.ts", value: "// more tests\n" })
			expect(saved.changed).toContain("test/search.test.ts")
			expect((yield* Effect.flip(sessions.saveFile({ id: "search", path: "nope.ts", value: "" })))._tag).toBe("SessionRefused")
			const noted = yield* sessions.note({ id: "search", text: "Looks good" })
			expect(noted.messages.at(-1)?.body).toBe("Looks good")
			const ready = yield* sessions.requestReview("reminders")
			expect(ready.pullRequest).toMatchObject({ state: "open", review: "requested" })
		})))
})

describe("coding agent: routes", () => {
	it("prints and parses every screen", () => {
		expect(CodingAgentRoute.print(CodingAgentRoute.Sessions())).toBe("/")
		expect(CodingAgentRoute.print(CodingAgentRoute.NewSession())).toBe("/sessions/new")
		expect(CodingAgentRoute.print(CodingAgentRoute.Session({ params: { id: "reminders" } }))).toBe("/sessions/reminders")
		expect(CodingAgentRoute.print(CodingAgentRoute.PullRequest({ params: { id: "reminders" } }))).toBe("/sessions/reminders/pull-request")
		const parsed = CodingAgentRoute.parse("/sessions/new")
		expect(parsed._tag === "Some" && parsed.value._tag).toBe("NewSession")
		const pr = CodingAgentRoute.parse("/sessions/audit/pull-request")
		expect(pr._tag === "Some" && pr.value._tag).toBe("PullRequest")
		const unknown = CodingAgentRoute.parse("/nowhere/at/all")
		expect(unknown._tag === "Some" && unknown.value._tag).toBe("NotFound")
	})
})
