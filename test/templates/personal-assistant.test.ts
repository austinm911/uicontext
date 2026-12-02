import { Effect, Layer, Stream } from "effect"
import { describe, expect, it } from "vitest"
import { dayOf } from "../../src/templates/personal-assistant/domain/Assistant.ts"
import { PersonalAssistantRoute } from "../../src/templates/personal-assistant/routes.ts"
import { Assistant } from "../../src/templates/personal-assistant/services/Assistant.ts"
import { SampleLatency } from "../../src/templates/shared/sample.ts"

// The personal assistant's sample service: what a backend must do for the template to work, checked
// against the in-memory implementation, and the routes every screen links with.

const run = <A, E>(effect: Effect.Effect<A, E, Assistant>) =>
	Effect.runPromise(effect.pipe(Effect.provide(Assistant.sample.pipe(Layer.provide(Layer.succeed(SampleLatency, 0))))))

describe("personal assistant: sample Assistant service", () => {
	it("starts from the sample day", () =>
		run(Effect.gen(function* () {
			const assistant = yield* Assistant
			expect((yield* assistant.conversation).map((m) => m.id)).toEqual(["m0", "morning-brief"])
			expect((yield* assistant.agenda).map((e) => e.time)).toEqual(["9:30 AM", "11:00 AM", "2:00 PM"])
			expect((yield* assistant.tasks).filter((t) => !t.done)).toHaveLength(2)
			expect((yield* assistant.proposals).every((p) => p.state._tag === "Pending")).toBe(true)
		})))

	it("streams a reply from the day and stores both messages", () =>
		run(Effect.gen(function* () {
			const assistant = yield* Assistant
			const chunks = yield* Stream.runCollect(assistant.ask({ id: "m2", replyId: "m3", text: "What’s on my calendar?", at: "2026-11-30T14:00:00.000Z" }))
			const reply = [...chunks].join("")
			expect(chunks.length).toBeGreaterThan(3)
			expect(reply).toContain("9:30 AM · Workshop prep")
			const stored = yield* assistant.conversation
			expect(stored.map((m) => m.id)).toEqual(["m0", "morning-brief", "m2", "m3"])
			expect(stored.at(-1)?.body).toBe(reply)
		})))

	it("adds and checks off tasks, and refuses a task without a name", () =>
		run(Effect.gen(function* () {
			const assistant = yield* Assistant
			const task = yield* assistant.addTask("  Book the train  ")
			expect(task).toMatchObject({ title: "Book the train", done: false })
			expect((yield* assistant.setTaskDone(task.id, true)).done).toBe(true)
			expect((yield* Effect.flip(assistant.addTask(" ")))._tag).toBe("AssistantRefused")
			expect((yield* Effect.flip(assistant.setTaskDone("nope", true)))._tag).toBe("TaskNotFound")
		})))

	it("answers a proposal by its digest, moves the calendar, and refuses a second answer", () =>
		run(Effect.gen(function* () {
			const assistant = yield* Assistant
			const stale = yield* Effect.flip(assistant.answer({ id: "prep-time", digest: "prep-time:v0", choice: "approve", at: "2026-11-30T14:00:00.000Z" }))
			expect(stale.reason).toContain("changed")
			const answered = yield* assistant.answer({ id: "prep-time", digest: "prep-time:v1", choice: "approve", at: "2026-11-30T14:00:00.000Z" })
			expect(answered.state).toMatchObject({ _tag: "Answered", choice: "approve" })
			expect((yield* assistant.agenda).find((e) => e.id === "prep")?.time).toBe("10:30 AM")
			const again = yield* Effect.flip(assistant.answer({ id: "prep-time", digest: "prep-time:v1", choice: "decline", at: "2026-11-30T14:01:00.000Z" }))
			expect(again.reason).toContain("already")
		})))
})

describe("personal assistant: routes and time", () => {
	it("prints and parses every screen", () => {
		expect(PersonalAssistantRoute.print(PersonalAssistantRoute.Today())).toBe("/")
		expect(PersonalAssistantRoute.print(PersonalAssistantRoute.Chat())).toBe("/chat")
		expect(PersonalAssistantRoute.print(PersonalAssistantRoute.Tasks())).toBe("/tasks")
		expect(PersonalAssistantRoute.print(PersonalAssistantRoute.Approvals())).toBe("/approvals")
		const unknown = PersonalAssistantRoute.parse("/nowhere")
		expect(unknown._tag === "Some" && unknown.value._tag).toBe("NotFound")
	})

	it("reads the person's day from the clock, in their time zone", () => {
		expect(dayOf("2026-11-30T13:45:00.000Z")).toEqual({ date: "Monday, November 30", greeting: "Good morning" })
		expect(dayOf("2026-12-01T03:00:00.000Z")).toEqual({ date: "Monday, November 30", greeting: "Good evening" })
	})
})
