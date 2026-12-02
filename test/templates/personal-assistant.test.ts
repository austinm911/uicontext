import { Effect, Layer, Stream } from "effect"
import { describe, expect, it } from "vitest"
import { taskHref } from "../../src/templates/personal-assistant/routes.ts"
import { Assistants } from "../../src/templates/personal-assistant/services/Assistants.ts"
import { scriptFor, titleFor } from "../../src/templates/personal-assistant/services/seed.ts"
import { SampleLatency } from "../../src/templates/shared/sample.ts"

// The personal assistant's sample service: a task left mid-run picks up when watched and ticks its
// plan to an approval; a new task restates the job and runs; answers land once.

const run = <A, E>(effect: Effect.Effect<A, E, Assistants>) =>
	Effect.runPromise(effect.pipe(Effect.provide(Assistants.sample), Effect.provide(Layer.succeed(SampleLatency, 0))))

const settled = (assistants: Assistants["Service"], task: string) =>
	assistants.thread(task).pipe(
		Stream.filter((t) => !t.running && t.entries.some((e) => e._tag === "Outcome" || e._tag === "Ask")),
		Stream.runHead,
		Effect.map((head) => (head._tag === "Some" ? head.value : undefined)),
	)

describe("personal assistant: sample Assistants service", () => {
	it("lists seven assistants, Accounts and the main one starred, with the active task first", () =>
		run(Effect.gen(function* () {
			const assistants = yield* Assistants
			const head = yield* Stream.runHead(assistants.overview)
			const overview = head._tag === "Some" ? head.value : undefined
			expect(overview?.assistants.filter((a) => a.workspace === "harbor")).toHaveLength(7)
			expect(overview?.assistants.filter((a) => a.starred).map((a) => a.id)).toEqual(["main", "accounts"])
			expect(overview?.tasks[0]).toMatchObject({ id: "alder-4410", state: "working", unread: true })
		})))

	it("finishes the 4410 plan, finds the money, and matches it on approval", () =>
		run(Effect.gen(function* () {
			const assistants = yield* Assistants
			const thread = yield* settled(assistants, "alder-4410")
			const plan = thread?.entries.find((e) => e._tag === "Plan")
			expect(plan?._tag === "Plan" && plan.items.every((i) => i.status === "done")).toBe(true)
			expect(thread?.tabs.map((t) => t.id)).toEqual(["invoice", "remittance", "bank"])
			expect(thread?.files.map((f) => f.name)).toContain("operating-november.csv")
			const ask = thread?.entries.find((e) => e._tag === "Ask")
			yield* assistants.answer("alder-4410", ask!.id, "approve")
			expect((yield* Effect.flip(assistants.answer("alder-4410", ask!.id, "approve")))._tag).toBe("AssistantRefused")
			const done = yield* assistants.thread("alder-4410").pipe(Stream.filter((t) => t.entries.some((e) => e._tag === "Outcome" && e.title === "Alder's payment is matched.")), Stream.runHead)
			const after = done._tag === "Some" ? done.value : undefined
			// the evidence follows the outcome: the invoice shows paid, in front
			expect(after?.active).toBe("invoice")
			expect(after?.tabs.find((t) => t.id === "invoice")?.page).toMatchObject({ tone: "paid", status: "Paid · Nov 17", total: "$0.00" })
		})))

	it("starts a new task: restates the job, runs the plan, and asks before buying", () =>
		run(Effect.gen(function* () {
			const assistants = yield* Assistants
			const task = yield* assistants.create("personal", "My car insurance renews next month. Find me something cheaper.")
			expect(task.title).toBe("My car insurance renews next month")
			const thread = yield* settled(assistants, task.id)
			expect(thread?.entries.find((e) => e._tag === "Plan")).toMatchObject({ text: scriptFor("personal", "insurance").restate })
			expect(thread?.entries.find((e) => e._tag === "Ask")).toMatchObject({ title: "Renew with Harbor Mutual" })
			expect((yield* Effect.flip(assistants.create("personal", "   ")))._tag).toBe("AssistantRefused")
		})))

	it("works on the invoice it was given, not the sample one", () =>
		run(Effect.gen(function* () {
			const assistants = yield* Assistants
			const task = yield* assistants.create("accounts", "Chase Kestrel Foods about invoice 4471. It's 50 days overdue.")
			const thread = yield* settled(assistants, task.id)
			const plan = thread?.entries.find((e) => e._tag === "Plan")
			expect(plan).toMatchObject({ text: "I'll check invoice 4471, read what Kestrel last said, and draft a polite reminder for you to send." })
			expect(plan?._tag === "Plan" ? plan.items.map((i) => i.label) : []).toEqual(["Open invoice 4471", "Read Kestrel's last emails", "Draft a reminder"])
			expect(thread?.tabs[0]?.page).toMatchObject({ _tag: "Invoice", number: "4471", customer: "Kestrel Foods" })
			expect(thread?.entries.find((e) => e._tag === "Ask")).toMatchObject({ title: "Send Kestrel Foods a reminder about 4471" })
		})))

	it("closes a browser tab and shows its neighbour", () =>
		run(Effect.gen(function* () {
			const assistants = yield* Assistants
			yield* settled(assistants, "alder-4410")
			yield* assistants.selectTab("alder-4410", "remittance")
			yield* assistants.closeTab("alder-4410", "remittance")
			const head = yield* Stream.runHead(assistants.thread("alder-4410"))
			const thread = head._tag === "Some" ? head.value : undefined
			expect(thread?.tabs.map((t) => t.id)).toEqual(["invoice", "bank"])
			expect(thread?.active).toBe("bank")
		})))
})

describe("personal assistant: words", () => {
	it("titles a task from its first sentence, short", () => {
		expect(titleFor("alder supply says they paid 4410. it still shows overdue")).toBe("Alder supply says they paid 4410")
		expect(titleFor("x".repeat(80)).length).toBeLessThanOrEqual(48)
		expect(taskHref("alder-4410")).toBe("/tasks/alder-4410")
	})
})
