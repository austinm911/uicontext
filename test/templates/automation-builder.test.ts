import { Effect, Layer } from "effect"
import { describe, expect, it } from "vitest"
import { WorkflowRoute } from "../../src/templates/automation-builder/routes.ts"
import { Workflows } from "../../src/templates/automation-builder/services/Workflows.ts"
import { SampleLatency } from "../../src/templates/shared/sample.ts"

// The workflow builder's sample service: what a backend must do for the template to work, checked
// against the in-memory implementation, and the routes every screen links with.

const at = "2026-11-30T14:00:00.000Z"
const run = <A, E>(effect: Effect.Effect<A, E, Workflows>) =>
	Effect.runPromise(effect.pipe(Effect.provide(Workflows.sample.pipe(Layer.provide(Layer.succeed(SampleLatency, 0))))))

describe("workflow builder: sample Workflows service", () => {
	it("lists the workflows with their runs", () =>
		run(Effect.gen(function* () {
			const workflows = yield* Workflows
			const all = yield* workflows.list
			expect(all.map((w) => [w.id, w.status, w.runs])).toEqual([["lead-intake", "draft", 2], ["pipeline-digest", "on", 3], ["churn-alert", "off", 0]])
			expect(all[0]?.lastRun?.status).toBe("failed")
			expect((yield* Effect.flip(workflows.get("nope")))._tag).toBe("WorkflowNotFound")
		})))

	it("saves steps, tests one, and tests the workflow up to the first step that isn't set up", () =>
		run(Effect.gen(function* () {
			const workflows = yield* Workflows
			const churn = yield* workflows.get("churn-alert")
			expect((yield* workflows.testStep("churn-alert", "owner")).ok).toBe(false)
			const failed = yield* workflows.test("churn-alert", at)
			expect(failed).toMatchObject({ status: "failed", startedAt: at, trigger: "Test" })
			expect((yield* workflows.run("churn-alert", failed.id))?.steps.map((s) => s.status)).toEqual(["succeeded", "succeeded", "failed"])
			yield* workflows.saveSteps("churn-alert", churn.steps.map((s) => (s.id === "owner" ? { ...s, mapping: "@iris" } : s)))
			expect((yield* workflows.testStep("churn-alert", "owner")).ok).toBe(true)
			const passed = yield* workflows.test("churn-alert", at)
			expect(passed.status).toBe("succeeded")
			expect((yield* workflows.runs("churn-alert")).map((r) => r.id)).toEqual([passed.id, failed.id])
		})))

	it("replays runs and deletes them", () =>
		run(Effect.gen(function* () {
			const workflows = yield* Workflows
			const [replay] = yield* workflows.replay("lead-intake", ["run-seed-2"], "failed", at)
			expect(replay?.trigger).toBe("Replay from the failed step")
			const history = yield* workflows.runs("lead-intake")
			expect(history[0]?.id).toBe(replay?.id)
			expect(history.find((r) => r.id === "run-seed-2")?.replayCount).toBe(1)
			yield* workflows.deleteRuns("lead-intake", ["run-seed-1"])
			expect((yield* workflows.run("lead-intake", "run-seed-1"))).toBe(null)
		})))

	it("applies and undoes the assistant's proposals on the steps", () =>
		run(Effect.gen(function* () {
			const workflows = yield* Workflows
			yield* workflows.answer("lead-intake", "accept", ["fallback-email"])
			const mapping = () => Effect.map(workflows.get("lead-intake"), (w) => w.steps.find((s) => s.id === "contact")?.mapping)
			expect(yield* mapping()).toBe("{{form.email ?? form.work_email}}")
			yield* workflows.answer("lead-intake", "undo", ["fallback-email"])
			expect(yield* mapping()).toBe("{{form.email}}")
			yield* workflows.answer("lead-intake", "dismiss", ["sales-channel"])
			expect((yield* workflows.assistant("lead-intake")).changes.map((c) => c.status)).toEqual(["undone", "dismissed"])
			yield* workflows.ask("lead-intake", { text: "How many steps?", mode: "ask", at })
			expect((yield* workflows.assistant("lead-intake")).messages.at(-1)?.body).toContain("3 steps")
		})))

	it("creates a draft with an empty trigger", () =>
		run(Effect.gen(function* () {
			const workflows = yield* Workflows
			const created = yield* workflows.create({ title: "Renewal reminder" })
			expect(created).toMatchObject({ title: "Renewal reminder", status: "draft" })
			expect(created.steps).toHaveLength(1)
			expect((yield* workflows.list).map((w) => w.id)).toContain(created.id)
		})))
})

describe("workflow builder: routes", () => {
	it("prints and parses every screen", () => {
		expect(WorkflowRoute.print(WorkflowRoute.Workflows())).toBe("/")
		expect(WorkflowRoute.print(WorkflowRoute.Workflow({ params: { id: "lead-intake" } }))).toBe("/workflows/lead-intake")
		expect(WorkflowRoute.print(WorkflowRoute.Runs({ params: { id: "lead-intake" } }))).toBe("/workflows/lead-intake/runs")
		expect(WorkflowRoute.print(WorkflowRoute.Run({ params: { id: "lead-intake", run: "run-seed-2" } }))).toBe("/workflows/lead-intake/runs/run-seed-2")
		const unknown = WorkflowRoute.parse("/nowhere/at/all")
		expect(unknown._tag === "Some" && unknown.value._tag).toBe("NotFound")
	})
})
