import { Effect, Layer } from "effect"
import { describe, expect, it } from "vitest"
import {
	describeConditions, earlierSteps, editStep, findStep, numbering, problemsOf, resolve,
} from "../../src/templates/automation-builder/domain/Workflow.ts"
import { WorkflowRoute } from "../../src/templates/automation-builder/routes.ts"
import { Workflows } from "../../src/templates/automation-builder/services/Workflows.ts"
import { seedConnections, seedWorkflows } from "../../src/templates/automation-builder/services/seed.ts"
import { SampleLatency } from "../../src/templates/shared/sample.ts"

// The workflow builder's sample service: what a backend must do for the template to work, checked
// against the in-memory implementation, and the domain helpers the editor builds on.

const at = "2026-11-30T14:00:00.000Z"
const run = <A, E>(effect: Effect.Effect<A, E, Workflows>) =>
	Effect.runPromise(effect.pipe(Effect.provide(Workflows.sample.pipe(Layer.provide(Layer.succeed(SampleLatency, 0))))))
const lead = seedWorkflows.find((w) => w.id === "lead-intake")!

describe("workflow builder: domain", () => {
	it("numbers steps inside paths and loops", () => {
		const numbers = numbering(lead.steps)
		expect([numbers.get("form"), numbers.get("size"), numbers.get("contact"), numbers.get("notify"), numbers.get("reply"), numbers.get("log")])
			.toEqual(["1", "3", "3A.1", "3A.2", "3B.1", "4"])
	})

	it("offers each step only the data of steps a run finishes before it", () => {
		expect(earlierSteps(lead.steps, "notify")?.map((s) => s.id)).toEqual(["form", "has-email", "contact"])
		expect(earlierSteps(lead.steps, "reply")?.map((s) => s.id)).toEqual(["form", "has-email"])
		expect(earlierSteps(lead.steps, "big")?.map((s) => s.id)).toEqual(["form", "has-email"])
	})

	it("resolves pills to samples and says rules in words", () => {
		expect(resolve("{{form.name}} at {{form.company}}", lead.steps)).toBe("Iris Morrow at Halcyon Health")
		const size = findStep(lead.steps, "size")!
		expect(describeConditions(size.paths[0]!.conditions, lead.steps)).toBe("Company size is more than 200")
	})

	it("lists what needs setup: an expired account, an empty field, data from a removed step", () => {
		expect(problemsOf(lead.steps, seedConnections)).toEqual([{ step: "reply", text: "Reconnect the account" }])
		const broken = editStep(lead.steps, "contact", (s) => ({ ...s, fields: { ...s.fields, email: "{{gone.email}}", name: "" } }))
		expect(problemsOf(broken, seedConnections).map((p) => p.text)).toContain("Uses data that’s gone")
		const churn = seedWorkflows.find((w) => w.id === "churn-alert")!
		expect(problemsOf(churn.steps, seedConnections)).toEqual([{ step: "owner", text: "Fill in Message" }])
	})
})

describe("workflow builder: sample Workflows service", () => {
	it("lists the workflows with their runs and what needs setup", () =>
		run(Effect.gen(function* () {
			const workflows = yield* Workflows
			const all = yield* workflows.list
			expect(all.map((w) => [w.id, w.status, w.runs, w.problems])).toEqual([["lead-intake", "draft", 2, 1], ["pipeline-digest", "on", 3, 0], ["churn-alert", "off", 0, 1]])
			expect(all[0]?.lastRun?.status).toBe("failed")
			expect((yield* Effect.flip(workflows.get("nope")))._tag).toBe("WorkflowNotFound")
		})))

	it("plays seed runs through the paths: the small company fails at the expired account, the big one succeeds", () =>
		run(Effect.gen(function* () {
			const workflows = yield* Workflows
			const [failed, passed] = yield* workflows.runs("lead-intake")
			const failedSteps = (yield* workflows.run("lead-intake", failed!.id))!.steps
			expect(failedSteps.map((s) => [s.id, s.status])).toEqual([["form", "succeeded"], ["has-email", "succeeded"], ["size", "succeeded"], ["reply", "failed"], ["log", "skipped"]])
			expect(failedSteps.find((s) => s.id === "reply")?.fix?.label).toBe("Reconnect Mail")
			// the failed step still shows what it was given, so its input can be checked
			expect(JSON.parse(failedSteps.find((s) => s.id === "reply")?.input ?? "{}")).toMatchObject({ To: "tomas@reyes.example" })
			expect(failed?.cost).toEqual({ value: 1, unit: "task" })
			const passedSteps = (yield* workflows.run("lead-intake", passed!.id))!.steps
			expect(passedSteps.map((s) => s.id)).toEqual(["form", "has-email", "size", "contact", "notify", "log"])
			expect(passed?.status).toBe("succeeded")
		})))

	it("tests a step with the samples before it, and refuses one that isn't set up", () =>
		run(Effect.gen(function* () {
			const workflows = yield* Workflows
			const ok = yield* workflows.testStep("lead-intake", "notify", at)
			expect(ok.status).toBe("succeeded")
			expect(ok.input.message).toContain("Iris Morrow from Halcyon Health (240 people)")
			const bad = yield* workflows.testStep("lead-intake", "reply", at)
			expect(bad.status).toBe("failed")
			expect(bad.error).toContain("sign-in expired")
		})))

	it("publishes only when every step is set up, then turns on and off", () =>
		run(Effect.gen(function* () {
			const workflows = yield* Workflows
			const refused = yield* Effect.flip(workflows.publish("lead-intake", "", at))
			expect(refused._tag === "NotReadyToPublish" && refused.problems.map((p) => p.step)).toEqual(["reply"])
			expect((yield* Effect.flip(workflows.setOn("lead-intake", true)))._tag).toBe("NeverPublished")
			yield* workflows.connect("mail", "mail-maya")
			const published = yield* workflows.publish("lead-intake", "First version", at)
			expect(published).toMatchObject({ live: 1, status: "on", changed: false })
			expect((yield* workflows.setOn("lead-intake", false)).status).toBe("off")
			expect((yield* workflows.versions("lead-intake")).map((v) => [v.number, v.note])).toEqual([[1, "First version"]])
		})))

	it("restores an earlier version into the draft", () =>
		run(Effect.gen(function* () {
			const workflows = yield* Workflows
			const restored = yield* workflows.restore("pipeline-digest", 1)
			expect(restored.steps.map((s) => s.id)).toEqual(["weekly", "post"])
			expect(restored.changed).toBe(true)
		})))

	it("replays a run from a step, reusing the steps before it", () =>
		run(Effect.gen(function* () {
			const workflows = yield* Workflows
			const [failed] = yield* workflows.runs("lead-intake")
			yield* workflows.connect("mail", "mail-maya")
			const replay = yield* workflows.replayFromStep("lead-intake", failed!.id, "size", at)
			const steps = (yield* workflows.run("lead-intake", replay.id))!.steps
			expect(steps.filter((s) => s.reused === true).map((s) => s.id)).toEqual(["form", "has-email"])
			expect((yield* workflows.runs("lead-intake")).find((r) => r.id === failed!.id)?.replayCount).toBe(1)
		})))

	it("applies and undoes the assistant's proposals on a step's field", () =>
		run(Effect.gen(function* () {
			const workflows = yield* Workflows
			const email = () => Effect.map(workflows.get("lead-intake"), (w) => findStep(w.steps, "contact")?.fields.email)
			yield* workflows.answer("lead-intake", "accept", ["work-email"])
			expect(yield* email()).toBe("{{form.work_email}}")
			yield* workflows.answer("lead-intake", "undo", ["work-email"])
			expect(yield* email()).toBe("{{form.email}}")
		})))

	it("turns a request that names an app step into a proposal to add it, on the path it points at", () =>
		run(Effect.gen(function* () {
			const workflows = yield* Workflows
			yield* workflows.ask("lead-intake", { text: "Also add a Task Board task for big companies", mode: "build", at })
			const { changes, messages } = yield* workflows.assistant("lead-intake")
			const added = changes.at(-1)!
			expect(added).toMatchObject({ title: "Add “Create task” in Task Board", status: "proposed", target: { label: "Path · Large company" } })
			expect(messages.at(-1)?.body).toContain("Large company")
			const big = () => Effect.map(workflows.get("lead-intake"), (w) => findStep(w.steps, "size")!.paths[0]!.steps.map((s) => s.app))
			yield* workflows.answer("lead-intake", "accept", [added.id])
			expect(yield* big()).toEqual(["crm", "chat", "tasks"])
			yield* workflows.answer("lead-intake", "undo", [added.id])
			expect(yield* big()).toEqual(["crm", "chat"])
			yield* workflows.ask("lead-intake", { text: "make it nicer", mode: "build", at })
			expect((yield* workflows.assistant("lead-intake")).messages.at(-1)?.body).toContain("The proposals below")
		})))

	it("creates a draft with an empty trigger", () =>
		run(Effect.gen(function* () {
			const workflows = yield* Workflows
			const created = yield* workflows.create({ title: "Renewal reminder" })
			expect(created).toMatchObject({ title: "Renewal reminder", status: "draft", live: null })
			expect(created.steps.map((s) => [s.kind, s.app])).toEqual([["trigger", ""]])
		})))
})

describe("workflow builder: routes", () => {
	it("prints and parses every screen", () => {
		expect(WorkflowRoute.print(WorkflowRoute.Workflows())).toBe("/")
		expect(WorkflowRoute.print(WorkflowRoute.Workflow({ params: { id: "lead-intake" } }))).toBe("/workflows/lead-intake")
		expect(WorkflowRoute.print(WorkflowRoute.Workflow({ params: { id: "lead-intake" }, search: { step: "reply" } }))).toBe("/workflows/lead-intake?step=reply")
		expect(WorkflowRoute.print(WorkflowRoute.Runs({ params: { id: "lead-intake" } }))).toBe("/workflows/lead-intake/runs")
		expect(WorkflowRoute.print(WorkflowRoute.Run({ params: { id: "lead-intake", run: "run-1" } }))).toBe("/workflows/lead-intake/runs/run-1")
		const unknown = WorkflowRoute.parse("/nowhere/at/all")
		expect(unknown._tag === "Some" && unknown.value._tag).toBe("NotFound")
	})
})
