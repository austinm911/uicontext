import { Effect, Layer, Stream } from "effect"
import { describe, expect, it } from "vitest"
import { SampleLatency } from "../../src/templates/shared/sample.ts"
import { TeamAssistantRoute } from "../../src/templates/team-assistant/routes.ts"
import { Team } from "../../src/templates/team-assistant/services/Team.ts"

// The team assistant's sample service: what a backend must do for the template to work, checked
// against the in-memory implementation, and the routes every screen links with.

const run = <A, E>(effect: Effect.Effect<A, E, Team>) =>
	Effect.runPromise(effect.pipe(Effect.provide(Team.sample.pipe(Layer.provide(Layer.succeed(SampleLatency, 0))))))
const at = "2026-11-30T14:00:00.000Z"

describe("team assistant: sample Team service", () => {
	it("lists channels and reads one with its approval", () =>
		run(Effect.gen(function* () {
			const team = yield* Team
			expect((yield* team.channels).map((c) => c.id)).toEqual(["triage", "payments", "general"])
			const triage = yield* team.channel("triage")
			expect(triage.messages).toHaveLength(7)
			expect(triage.approvals.map((a) => a.message)).toEqual(["t-approve"])
			expect(triage.next).toBe(1)
			expect((yield* Effect.flip(team.channel("nope")))._tag).toBe("ChannelNotFound")
		})))

	it("posts, numbers the next message, and streams Scout's reply into the channel", () =>
		run(Effect.gen(function* () {
			const team = yield* Team
			yield* team.post({ channel: "payments", id: "payments-1-0", body: "@Scout summarize this channel", at })
			const chunks = yield* Stream.runCollect(team.ask({ channel: "payments", id: "payments-1-1", body: "@Scout summarize this channel", at }))
			const payments = yield* team.channel("payments")
			expect(payments.next).toBe(3)
			const reply = payments.messages.at(-1)
			expect(reply).toMatchObject({ id: "payments-1-1", actor: { id: "scout" }, status: { status: "succeeded" } })
			expect(reply?.body).toBe([...chunks].join(""))
			expect(reply?.body).toContain("since yesterday")
		})))

	it("replies in a thread and updates the thread's summary", () =>
		run(Effect.gen(function* () {
			const team = yield* Team
			yield* team.reply({ channel: "triage", parent: "t2", id: "triage-1-0", body: "Done", at })
			const thread = yield* team.thread("triage", "t2")
			expect(thread.replies.map((m) => m.id)).toEqual(["r1", "r2", "r3", "triage-1-0"])
			expect(thread.parent.replies?.count).toBe(4)
		})))

	it("reacts, takes a reaction back, and dismisses a private message", () =>
		run(Effect.gen(function* () {
			const team = yield* Team
			yield* team.react({ message: "t5", emoji: "👍", on: true })
			const reacted = (yield* team.channel("triage")).messages.find((m) => m.id === "t5")
			expect(reacted?.reactions).toEqual([{ emoji: "👍", count: 1, mine: true, names: ["Maya Chen"] }])
			yield* team.react({ message: "t5", emoji: "👍", on: false })
			expect((yield* team.channel("triage")).messages.find((m) => m.id === "t5")?.reactions).toEqual([])
			yield* team.dismiss("t4")
			expect((yield* team.channel("triage")).messages.some((m) => m.id === "t4")).toBe(false)
		})))

	it("answers an approval by its digest, posts Scout's follow-up, and refuses a second answer", () =>
		run(Effect.gen(function* () {
			const team = yield* Team
			const stale = yield* Effect.flip(team.answer({ message: "t-approve", digest: "old", choice: "approve", id: "triage-1-0", at }))
			expect(stale.reason).toContain("changed")
			yield* team.answer({ message: "t-approve", digest: "issues.update:PAY-412,415,418:7f3a", choice: "approve", id: "triage-1-0", at })
			const triage = yield* team.channel("triage")
			expect(triage.approvals[0]?.state).toMatchObject({ _tag: "Answered", choice: "approve" })
			expect(triage.messages.at(-1)).toMatchObject({ id: "triage-1-0", status: { label: "Moved 3 issues to Payments" } })
			const again = yield* Effect.flip(team.answer({ message: "t-approve", digest: "issues.update:PAY-412,415,418:7f3a", choice: "deny", id: "triage-2-0", at }))
			expect(again.reason).toContain("already")
		})))

	it("saves settings and refuses an empty name", () =>
		run(Effect.gen(function* () {
			const team = yield* Team
			const saved = yield* team.saveSettings({ ...(yield* team.settings), name: " Ranger ", mentionsOnly: false })
			expect(saved).toMatchObject({ name: "Ranger", mentionsOnly: false })
			expect((yield* team.settings).name).toBe("Ranger")
			expect((yield* Effect.flip(team.saveSettings({ ...saved, name: "" })))._tag).toBe("TeamRefused")
		})))
})

describe("team assistant: routes", () => {
	it("prints and parses every screen, threads included", () => {
		expect(TeamAssistantRoute.print(TeamAssistantRoute.Home())).toBe("/")
		expect(TeamAssistantRoute.print(TeamAssistantRoute.Channel({ params: { channel: "triage" } }))).toBe("/channels/triage")
		expect(TeamAssistantRoute.print(TeamAssistantRoute.Thread({ params: { channel: "triage", thread: "t2" } }))).toBe("/channels/triage/threads/t2")
		expect(TeamAssistantRoute.print(TeamAssistantRoute.Settings())).toBe("/settings")
		const thread = TeamAssistantRoute.parse("/channels/triage/threads/t2")
		expect(thread._tag === "Some" && thread.value._tag).toBe("Thread")
	})
})
