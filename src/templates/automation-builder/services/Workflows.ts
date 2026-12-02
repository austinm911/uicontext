import { Context, Effect, Layer, Ref } from "effect"
import type { ProposedChange } from "../../../blocks/AssistantPanel.ts"
import type { RunStep, RunSummary } from "../../../kit/Runs.ts"
import type { ThreadMessage } from "../../../kit/Thread.ts"
import { roundTrip } from "../../shared/sample.ts"
import {
	appOf, type AssistantState, assistant, builder, configured, type RunRecord, type Step, type StepTest, titleOf, type Workflow, WorkflowNotFound,
	type WorkflowSummary,
} from "../domain/Workflow.ts"
import { seedConversations, seedProposals, seedRuns, seedRunSteps, seedWorkflows } from "./seed.ts"

// Every read and write the workflow builder makes goes through this service: workflows and their
// steps, test runs and replays, and the assistant beside the editor. Queries and Commands capture
// it; no page names it. To use your backend (your execution engine and its run log), implement
// `Workflows` and point `WorkflowsLive` at your Layer.

export class Workflows extends Context.Service<Workflows, {
	readonly list: Effect.Effect<ReadonlyArray<WorkflowSummary>>
	readonly get: (id: string) => Effect.Effect<Workflow, WorkflowNotFound>
	readonly create: (draft: { readonly title: string }) => Effect.Effect<Workflow>
	readonly saveSteps: (id: string, steps: ReadonlyArray<Step>) => Effect.Effect<Workflow, WorkflowNotFound>
	/** runs one step with sample data */
	readonly testStep: (id: string, step: string) => Effect.Effect<StepTest, WorkflowNotFound>
	/** runs the whole workflow as a test, at `at`; the new run */
	readonly test: (id: string, at: string) => Effect.Effect<RunSummary, WorkflowNotFound>
	readonly runs: (id: string) => Effect.Effect<ReadonlyArray<RunSummary>, WorkflowNotFound>
	readonly run: (id: string, run: string) => Effect.Effect<RunRecord | null>
	/** runs these again with the current steps: from the failed step, or from the start */
	readonly replay: (id: string, runs: ReadonlyArray<string>, from: "failed" | "start", at: string) => Effect.Effect<ReadonlyArray<RunSummary>, WorkflowNotFound>
	readonly deleteRuns: (id: string, runs: ReadonlyArray<string>) => Effect.Effect<void>
	readonly assistant: (id: string) => Effect.Effect<AssistantState>
	readonly ask: (id: string, ask: { readonly text: string; readonly mode: "build" | "ask"; readonly at: string }) => Effect.Effect<void, WorkflowNotFound>
	/** accepts, undoes or dismisses proposals; accepting and undoing change the steps */
	readonly answer: (id: string, answer: "accept" | "undo" | "dismiss", changes: ReadonlyArray<string>) => Effect.Effect<void, WorkflowNotFound>
}>()("automation-builder/Workflows") {
	/** In-memory workflows with sample runs, a short delay on every call, and a runner that only checks each step is set up. */
	static readonly sample = Layer.effect(Workflows, Effect.gen(function* () {
		const workflows = yield* Ref.make(seedWorkflows)
		const runs = yield* Ref.make(seedRuns)
		const runSteps = yield* Ref.make(seedRunSteps)
		const talk = yield* Ref.make<Readonly<Record<string, AssistantState>>>(Object.fromEntries(seedWorkflows.map(({ id }) => [id, {
			messages: seedConversations[id] ?? [], changes: seedProposals[id] ?? [],
		}])))
		const next = yield* Ref.make(1)
		const find = (id: string) => Effect.flatMap(Ref.get(workflows), (all) => {
			const workflow = all.find((w) => w.id === id)
			return workflow === undefined ? Effect.fail(new WorkflowNotFound({ id })) : Effect.succeed(workflow)
		})
		const setSteps = (id: string, f: (steps: ReadonlyArray<Step>) => ReadonlyArray<Step>) =>
			Ref.update(workflows, (all) => all.map((w) => (w.id === id ? { ...w, steps: f(w.steps) } : w)))
		/** Runs the steps: each succeeds until the first one that isn't set up, which fails, and the rest are skipped. */
		const execute = (workflow: Workflow, at: string, trigger: string) => Effect.gen(function* () {
			const n = yield* Ref.getAndUpdate(next, (x) => x + 1)
			const id = `run-${workflow.id}-${n}`
			const broken = workflow.steps.findIndex((step) => !configured(step))
			const run: RunSummary = {
				id, title: workflow.title, status: broken === -1 ? "succeeded" : "failed", trigger, startedAt: at, durationMs: 600 + 240 * workflow.steps.length,
				can: broken === -1 ? ["replayFromStart", "delete"] : ["replay", "replayFromStart", "delete"],
				...(broken === -1 ? {} : { reason: `Finish setting up step ${broken + 1}, ${titleOf(workflow.steps[broken]!)}.` }),
			}
			const steps = workflow.steps.map((step, index): RunStep => ({
				id: step.id, title: titleOf(step),
				status: broken === -1 || index < broken ? "succeeded" : index === broken ? "failed" : "skipped",
				...(broken === -1 || index < broken ? { output: JSON.stringify({ sample: true, value: step.mapping }, null, 2) } : {}),
				...(index === broken ? { output: JSON.stringify({ error: `${appOf(step)?.label ?? "This step"} needs ${step.event === "" ? "an event" : "a value"}` }, null, 2) } : {}),
			}))
			yield* Ref.update(runs, (all) => ({ ...all, [workflow.id]: [run, ...(all[workflow.id] ?? [])] }))
			yield* Ref.update(runSteps, (all) => ({ ...all, [id]: steps }))
			return run
		})
		const summary = (workflow: Workflow, all: Readonly<Record<string, ReadonlyArray<RunSummary>>>): WorkflowSummary => {
			const history = all[workflow.id] ?? []
			const last = history[0]
			return {
				id: workflow.id, title: workflow.title, description: workflow.description, status: workflow.status, steps: workflow.steps.length,
				runs: history.length, lastRun: last === undefined ? null : { status: last.status, startedAt: last.startedAt },
				apps: [...new Set(workflow.steps.flatMap((step) => appOf(step)?.label ?? []))],
			}
		}
		const setChange = (id: string, change: string, status: ProposedChange["status"]) =>
			Ref.update(talk, (all) => ({ ...all, [id]: { ...all[id]!, changes: all[id]!.changes.map((c) => (c.id === change ? { ...c, status } : c)) } }))
		return Workflows.of({
			list: roundTrip(Effect.gen(function* () {
				const all = yield* Ref.get(runs)
				return (yield* Ref.get(workflows)).map((w) => summary(w, all))
			})),
			get: (id) => roundTrip(find(id)),
			create: ({ title }) => roundTrip(Effect.gen(function* () {
				const n = yield* Ref.getAndUpdate(next, (x) => x + 1)
				const workflow: Workflow = {
					id: `workflow-${n}`, title: title.trim() || "Untitled workflow", description: "Describe what this workflow does.", status: "draft",
					steps: [{ id: "trigger", kind: "trigger", app: "forms", event: "", mapping: "", tested: false }],
				}
				yield* Ref.update(workflows, (all) => [...all, workflow])
				yield* Ref.update(runs, (all) => ({ ...all, [workflow.id]: [] }))
				yield* Ref.update(talk, (all) => ({ ...all, [workflow.id]: { messages: [], changes: [] } }))
				return workflow
			})),
			saveSteps: (id, steps) => roundTrip(Effect.gen(function* () {
				yield* find(id)
				yield* setSteps(id, () => steps)
				return yield* find(id)
			})),
			testStep: (id, stepId) => roundTrip(Effect.gen(function* () {
				const step = (yield* find(id)).steps.find((s) => s.id === stepId)
				const ok = step !== undefined && configured(step)
				if (ok) yield* setSteps(id, (steps) => steps.map((s) => (s.id === stepId ? { ...s, tested: true } : s)))
				return { ok, output: ok ? JSON.stringify({ sample: true, value: step.mapping }, null, 2) : "Set up the step before testing it." }
			})),
			test: (id, at) => roundTrip(Effect.flatMap(find(id), (workflow) => execute(workflow, at, "Test"))),
			runs: (id) => roundTrip(Effect.gen(function* () {
				yield* find(id)
				return (yield* Ref.get(runs))[id] ?? []
			})),
			run: (id, run) => roundTrip(Effect.gen(function* () {
				const found = ((yield* Ref.get(runs))[id] ?? []).find((r) => r.id === run)
				return found === undefined ? null : { run: found, steps: (yield* Ref.get(runSteps))[run] ?? [] }
			})),
			replay: (id, ids, from, at) => roundTrip(Effect.gen(function* () {
				const workflow = yield* find(id)
				const replayed = yield* Effect.forEach(ids, () => execute(workflow, at, from === "failed" ? "Replay from the failed step" : "Replay"))
				yield* Ref.update(runs, (all) => ({ ...all, [id]: (all[id] ?? []).map((r) => (ids.includes(r.id) ? { ...r, replayCount: (r.replayCount ?? 0) + 1 } : r)) }))
				return replayed
			})),
			deleteRuns: (id, ids) => roundTrip(Ref.update(runs, (all) => ({ ...all, [id]: (all[id] ?? []).filter((r) => !ids.includes(r.id)) }))),
			assistant: (id) => roundTrip(Effect.map(Ref.get(talk), (all) => all[id] ?? { messages: [], changes: [] })),
			ask: (id, { text, mode, at }) => roundTrip(Effect.gen(function* () {
				const workflow = yield* find(id)
				const reply = mode === "build"
					? ((yield* Ref.get(talk))[id]?.changes.some((c) => c.status === "proposed") === true
						? "The proposals below cover that. Accept them one by one, or all at once."
						: "I don’t see anything to change yet. Describe what the workflow should do, and I’ll propose steps.")
					: `This workflow has ${workflow.steps.length} steps; ${workflow.steps.filter(configured).length} are ready to run.`
				yield* Ref.update(talk, (all) => {
					const current = all[id] ?? { messages: [], changes: [] }
					const messages: ReadonlyArray<ThreadMessage> = [...current.messages,
						{ id: `ask-${current.messages.length}`, actor: builder, at, body: text },
						{ id: `answer-${current.messages.length}`, actor: assistant, at, body: reply }]
					return { ...all, [id]: { ...current, messages } }
				})
			})),
			answer: (id, answer, changes) => roundTrip(Effect.gen(function* () {
				yield* find(id)
				for (const change of (yield* Ref.get(talk))[id]?.changes ?? []) {
					if (!changes.includes(change.id)) continue
					const wanted = answer === "undo" ? "accepted" : "proposed"
					if (change.status !== wanted) continue
					if (answer !== "dismiss" && change.change._tag === "Diff") {
						const mapping = answer === "accept" ? change.change.after : change.change.before
						yield* setSteps(id, (steps) => steps.map((s) => (s.id === change.target.id ? { ...s, mapping, tested: false } : s)))
					}
					yield* setChange(id, change.id, answer === "accept" ? "accepted" : answer === "undo" ? "undone" : "dismissed")
				}
			})),
		})
	}))
}

/** The implementation the app runs. Swap in your backend's Layer here. */
export const WorkflowsLive = Workflows.sample
