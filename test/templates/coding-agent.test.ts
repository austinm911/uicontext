import { Effect, Layer, Stream } from "effect"
import { describe, expect, it } from "vitest"
import { Sessions } from "../../src/templates/coding-agent/services/Sessions.ts"
import { SampleLatency } from "../../src/templates/shared/sample.ts"

// The coding agent's sample runner: what a backend must do for the template to work. With no
// latency the runner's background work settles at once, so each check waits for the state it needs.

const run = <A, E>(effect: Effect.Effect<A, E, Sessions>, latency = 0) =>
	Effect.runPromise(Effect.scoped(effect.pipe(Effect.provide(Sessions.sample.pipe(Layer.provide(Layer.succeed(SampleLatency, latency)))))))

const until = (id: string, state: string, revision?: number) => Effect.gen(function* () {
	const sessions = yield* Sessions
	// scoped, so the watch lets go of the session's changes once it has what it waited for
	const found = yield* Effect.scoped(sessions.watch(id).pipe(Stream.filter((s) => s.state === state && (revision === undefined || s.revision === revision)), Stream.runHead))
	return found._tag === "Some" ? found.value : undefined
})

describe("coding agent: sample Sessions service", () => {
	it("reads the repository's files, edits one with a test, and asks before it runs anything", () =>
		run(Effect.gen(function* () {
			const sessions = yield* Sessions
			const started = yield* sessions.start({ repo: "fieldwork/workspace", task: "Add pagination to the audit log API" })
			const waiting = (yield* until(started.id, "waiting"))!
			expect(waiting.files.map((f) => f.path)).toEqual(["src/audit/types.ts", "src/audit/routes.ts", "test/audit/routes.test.ts"])
			expect(waiting.changed).toEqual(["src/audit/routes.ts", "test/audit/routes.test.ts"])
			expect(waiting.files.find((f) => f.path === "src/audit/routes.ts")?.after).toContain("cursor")
			// it restated the task as a plan before it started
			expect(waiting.messages[1]?.body).toBe("I’ll add pagination to the audit log API in src/audit/routes.ts, cover it in test/audit/routes.test.ts, and ask before I run the tests.")
			expect(waiting.gate?.state).toBe("pending")
			yield* sessions.answerGate({ id: started.id, gate: waiting.gate!.id, approve: true })
			const review = (yield* until(started.id, "review"))!
			// the gated step runs the tests once: one terminal entry, no second test step
			expect(review.terminal).toHaveLength(1)
			expect(review.steps.filter((s) => s.title.includes("bun test"))).toHaveLength(1)
			expect(review.pullRequest?.state).toBe("draft")
		})))

	it("changes the file and adds the test the task's words point at", () =>
		run(Effect.gen(function* () {
			const sessions = yield* Sessions
			const started = yield* sessions.start({ repo: "fieldwork/notifications", task: "Add retry with backoff to the webhook sender" })
			const waiting = (yield* until(started.id, "waiting"))!
			expect(waiting.changed).toEqual(["src/webhooks/send.ts", "test/webhooks/send.test.ts"])
			expect(waiting.files.find((f) => f.path === "src/webhooks/send.ts")?.after).toContain("sendWithRetry")
			// a task that names nothing known changes the repository's own file, with its test beside it
			const other = yield* sessions.start({ repo: "fieldwork/billing", task: "Tidy things up" })
			expect((yield* until(other.id, "waiting"))!.changed).toEqual(["src/invoices/totals.ts", "test/invoices/totals.test.ts"])
		})))

	it("takes a note on a finished change as a request to revise it", () =>
		run(Effect.gen(function* () {
			const sessions = yield* Sessions
			const started = yield* sessions.start({ repo: "fieldwork/billing", task: "Round each invoice line" })
			const waiting = (yield* until(started.id, "waiting"))!
			yield* sessions.answerGate({ id: started.id, gate: waiting.gate!.id, approve: true })
			yield* until(started.id, "review", 1)
			const fixing = yield* sessions.note({ id: started.id, text: "Round half to even instead" })
			expect(fixing.state).toBe("fixing")
			expect(fixing.messages.at(-1)?.body).toContain("run the tests again")
		})))

	it("stops the agent mid-work, and says so when there's nothing to stop", () =>
		run(Effect.gen(function* () {
			const sessions = yield* Sessions
			const started = yield* sessions.start({ repo: "fieldwork/notifications", task: "Batch reminder delivery" })
			const stopped = yield* sessions.stop(started.id)
			expect(stopped.state).toBe("stopped")
			expect(stopped.messages.at(-1)?.body).toContain("Stopped")
			expect((yield* Effect.flip(sessions.stop(started.id)))._tag).toBe("SessionRefused")
		}), 20))
})
