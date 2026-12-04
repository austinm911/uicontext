import { Effect, Layer, Stream } from "effect"
import { describe, expect, it } from "vitest"
import { Team } from "../../src/templates/team-assistant/services/Team.ts"
import { SampleLatency } from "../../src/templates/shared/sample.ts"

// The team assistant's sample service: Scout answers in a thread when it's mentioned there, and a
// change it's asked to make waits for approval in that thread.

const at = "2026-12-02T12:00:00.000Z"
const run = <A, E>(effect: Effect.Effect<A, E, Team>) =>
	Effect.runPromise(effect.pipe(Effect.provide(Team.sample.pipe(Layer.provide(Layer.succeed(SampleLatency, 0))))))

describe("team assistant: Scout in threads", () => {
	it("asks for approval in the thread, then does it there", () =>
		run(Effect.gen(function* () {
			const team = yield* Team
			yield* team.reply({ channel: "triage", parent: "t2", id: "r9", body: "@Scout assign PAY-418 to Kofi", at })
			const detail = yield* team.channel("triage")
			const approval = detail.approvals.find((a) => a.message === "r9-scout")!
			expect(approval).toMatchObject({ title: "Assign PAY-418 to Kofi Boateng", state: { _tag: "Pending" } })
			yield* team.answer({ message: "r9-scout", digest: approval.digest, choice: "approve", id: "r10", at })
			const replies = (yield* team.thread("triage", "t2")).replies
			expect(replies.at(-1)?.body).toBe("PAY-418 is assigned to Kofi Boateng.")
			expect(detail.messages.find((m) => m.id === "t2")?.replies?.count).toBe(5)
		})))

	it("answers a question in the thread, and acts at once when approvals are off", () =>
		run(Effect.gen(function* () {
			const team = yield* Team
			yield* team.reply({ channel: "triage", parent: "t2", id: "r9", body: "@Scout who owns invoices?", at })
			expect((yield* team.thread("triage", "t2")).replies.at(-1)?.body).toContain("Sasha owns invoices")
			yield* team.saveSettings({ ...(yield* team.settings), askBeforeChanges: false })
			yield* team.reply({ channel: "triage", parent: "t2", id: "r11", body: "@Scout close PAY-415", at })
			expect((yield* team.thread("triage", "t2")).replies.at(-1)?.body).toBe("PAY-415 is closed.")
			yield* team.reply({ channel: "triage", parent: "t2", id: "r12", body: "Thanks all", at })
			expect((yield* team.thread("triage", "t2")).replies.at(-1)?.body).toBe("Thanks all")
		})))
	it("turns a change asked for in the channel into an approval card there", () =>
		run(Effect.gen(function* () {
			const team = yield* Team
			yield* Stream.runDrain(team.ask({ channel: "triage", id: "c1", body: "@Scout assign PAY-418 to Kofi", at }))
			const approval = (yield* team.channel("triage")).approvals.find((a) => a.message === "c1")!
			expect(approval.title).toBe("Assign PAY-418 to Kofi Boateng")
			yield* team.answer({ message: "c1", digest: approval.digest, choice: "approve", id: "c2", at })
			expect((yield* team.channel("triage")).messages.at(-1)?.body).toBe("PAY-418 is assigned to Kofi Boateng.")
		})))
})
