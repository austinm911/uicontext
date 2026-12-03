import { Query } from "@effect/ui"
import { Schema } from "effect"
import { ProposedChange } from "../../../blocks/AssistantPanel.ts"
import type { Actor } from "../../../domain/Actor.ts"
import { CanvasStepKind } from "../../../kit/Canvas.ts"
import { conditionsOf, type MapperConditions } from "../../../kit/Mapper.ts"
import { RunStep, RunSummary } from "../../../kit/Runs.ts"
import { ConversationMessage } from "../../../kit/Conversation.ts"
import { appOf, type Connection, eventOf, operatorLabel } from "./Apps.ts"

// The workflow builder's nouns. A workflow is a trigger and the steps after it; a paths step
// carries its paths and a loop its body, each a sequence of steps. The steps here are the draft;
// publishing makes them a numbered version, and only a published workflow can be on. A run is one
// execution, made of steps with what each was given and returned.

/** What a step's test returned, and whether the step changed since. */
export const StepTest = Schema.Struct({
	status: Schema.Literals(["succeeded", "failed"]),
	at: Schema.String,
	/** what it returned, by output path */
	output: Schema.Record(Schema.String, Schema.String),
	/** what it was given, by field id, with the samples in place */
	input: Schema.Record(Schema.String, Schema.String),
	error: Schema.optional(Schema.String),
	stale: Schema.Boolean,
})
export type StepTest = typeof StepTest.Type

export interface Step {
	readonly id: string
	readonly kind: CanvasStepKind
	/** the app or tool, "" until chosen */
	readonly app: string
	/** what it does in the app, "" until chosen */
	readonly event: string
	readonly account: string | null
	/** a name the builder gave it; the event's name otherwise */
	readonly title: string | null
	/** each field's value, with `{{step.path}}` where it uses earlier data */
	readonly fields: Readonly<Record<string, string>>
	/** turned off: runs pass over it */
	readonly disabled: boolean
	readonly test: StepTest | null
	/** the trigger's sample record, which later steps map from */
	readonly sample: string | null
	/** a paths step's paths, or a loop's one body */
	readonly paths: ReadonlyArray<Path>
}
export interface Path {
	readonly id: string
	readonly label: string
	/** the rules, as the conditions field writes them */
	readonly conditions: string
	readonly steps: ReadonlyArray<Step>
}
export const Step: Schema.Codec<Step> = Schema.Struct({
	id: Schema.String,
	kind: CanvasStepKind,
	app: Schema.String,
	event: Schema.String,
	account: Schema.NullOr(Schema.String),
	title: Schema.NullOr(Schema.String),
	fields: Schema.Record(Schema.String, Schema.String),
	disabled: Schema.Boolean,
	test: Schema.NullOr(StepTest),
	sample: Schema.NullOr(Schema.String),
	paths: Schema.Array(Schema.suspend((): Schema.Codec<Path> => Path)),
})
export const Path: Schema.Codec<Path> = Schema.Struct({
	id: Schema.String,
	label: Schema.String,
	conditions: Schema.String,
	steps: Schema.Array(Schema.suspend((): Schema.Codec<Step> => Step)),
})

export const WorkflowStatus = Schema.Literals(["draft", "on", "off"])
export type WorkflowStatus = typeof WorkflowStatus.Type
export const statusLabel: Readonly<Record<WorkflowStatus, string>> = { draft: "Draft", on: "On", off: "Off" }

export const Version = Schema.Struct({
	number: Schema.Number,
	at: Schema.String,
	by: Schema.String,
	note: Schema.String,
	steps: Schema.Array(Step),
})
export type Version = typeof Version.Type

export const Workflow = Schema.Struct({
	id: Schema.String,
	title: Schema.String,
	description: Schema.String,
	/** draft until it's first published; then on or off */
	status: WorkflowStatus,
	/** the draft being edited */
	steps: Schema.Array(Step),
	/** the live version's number, or null before the first publish */
	live: Schema.NullOr(Schema.Number),
	/** the draft differs from the live version */
	changed: Schema.Boolean,
	/** email the builder when a run fails */
	alerts: Schema.Boolean,
})
export type Workflow = typeof Workflow.Type

/** A workflow in the list: what it is, and how its runs went. */
export const WorkflowSummary = Schema.Struct({
	id: Schema.String,
	title: Schema.String,
	description: Schema.String,
	status: WorkflowStatus,
	steps: Schema.Number,
	runs: Schema.Number,
	lastRun: Schema.NullOr(Schema.Struct({ status: Schema.String, startedAt: Schema.String })),
	apps: Schema.Array(Schema.String),
	/** steps that need setup before it can be published */
	problems: Schema.Number,
})
export type WorkflowSummary = typeof WorkflowSummary.Type

/** One run with its steps, for the run's detail. */
export const RunRecord = Schema.Struct({ run: RunSummary, steps: Schema.Array(RunStep) })
export type RunRecord = typeof RunRecord.Type

/** The assistant beside a workflow: what was said, and the changes it proposes to the steps. */
export const AssistantState = Schema.Struct({ messages: Schema.Array(ConversationMessage), changes: Schema.Array(ProposedChange) })
export type AssistantState = typeof AssistantState.Type

export class WorkflowNotFound extends Schema.TaggedError<WorkflowNotFound>()("WorkflowNotFound", { id: Schema.String }) {}
/** Publishing was refused: these steps need setup first. */
export class NotReadyToPublish extends Schema.TaggedError<NotReadyToPublish>()("NotReadyToPublish", {
	problems: Schema.Array(Schema.Struct({ step: Schema.String, text: Schema.String })),
}) {}
/** A workflow that was never published can't be turned on. */
export class NeverPublished extends Schema.TaggedError<NeverPublished>()("NeverPublished", {}) {}

export const WorkflowsTag = Query.Tag("automation-builder/workflows")
export const RunsTag = Query.Tag("automation-builder/runs")
export const AssistantTag = Query.Tag("automation-builder/assistant")
export const ConnectionsTag = Query.Tag("automation-builder/connections")

/** The person building, and the builder's assistant. With sign-in, `builder` comes from the session. */
export const builder: Actor = { id: "maya", name: "Maya Chen", kind: "person" }
export const assistant: Actor = { id: "relay-assistant", name: "Relay", kind: "agent" }

// ---------------------------------------------------------------------------
// Steps as a tree
// ---------------------------------------------------------------------------

/** A new step: nothing chosen yet. */
export const emptyStep = (id: string, kind: "trigger" | "action" = "action"): Step => ({
	id, kind, app: "", event: "", account: null, title: null, fields: {}, disabled: false, test: null, sample: null, paths: [],
})
export const emptyConditions = JSON.stringify({ match: "all", rules: [{ left: "", op: "", right: "" }] } satisfies MapperConditions)

/** Every step, depth first, in the order a run meets them. */
export const flatten = (steps: ReadonlyArray<Step>): ReadonlyArray<Step> =>
	steps.flatMap((s) => [s, ...s.paths.flatMap((p) => flatten(p.steps))])
export const allPaths = (steps: ReadonlyArray<Step>): ReadonlyArray<Path> =>
	steps.flatMap((s) => s.paths.flatMap((p) => [p, ...allPaths(p.steps)]))
export const findStep = (steps: ReadonlyArray<Step>, id: string) => flatten(steps).find((s) => s.id === id)
export const findPath = (steps: ReadonlyArray<Step>, id: string) => allPaths(steps).find((p) => p.id === id)

/** Change one sequence, the root (`"root"`) or a path by id, wherever it is. */
export const editSequence = (
	steps: ReadonlyArray<Step>,
	path: string,
	change: (steps: ReadonlyArray<Step>) => ReadonlyArray<Step>,
): ReadonlyArray<Step> =>
	path === "root"
		? change(steps)
		: steps.map((s) =>
				s.paths.length === 0
					? s
					: { ...s, paths: s.paths.map((p) => (p.id === path ? { ...p, steps: change(p.steps) } : { ...p, steps: editSequence(p.steps, path, change) })) },
			)
/** Change one step, wherever it is. */
export const editStep = (steps: ReadonlyArray<Step>, id: string, change: (step: Step) => Step): ReadonlyArray<Step> =>
	steps.map((s) => (s.id === id ? change(s) : s.paths.length === 0 ? s : { ...s, paths: s.paths.map((p) => ({ ...p, steps: editStep(p.steps, id, change) })) }))
/** Change one path, wherever it is. */
export const editPath = (steps: ReadonlyArray<Step>, id: string, change: (path: Path) => Path | null): ReadonlyArray<Step> =>
	steps.map((s) =>
		s.paths.length === 0
			? s
			: {
					...s,
					paths: s.paths.flatMap((p) => {
						if (p.id !== id) return [{ ...p, steps: editPath(p.steps, id, change) }]
						const next = change(p)
						return next === null ? [] : [next]
					}),
				},
	)
/** The sequence holding a step, and where. */
export const placeOf = (steps: ReadonlyArray<Step>, id: string, path = "root"): { readonly path: string; readonly index: number } | undefined => {
	const index = steps.findIndex((s) => s.id === id)
	if (index !== -1) return { path, index }
	for (const s of steps) {
		for (const p of s.paths) {
			const found = placeOf(p.steps, id, p.id)
			if (found !== undefined) return found
		}
	}
	return undefined
}

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
/** Each step's and path's number as the canvas shows it: 1, 2, 3A.1, 3B.1, 4.1 inside a loop. */
export const numbering = (steps: ReadonlyArray<Step>, prefix = ""): ReadonlyMap<string, string> => {
	const out = new Map<string, string>()
	steps.forEach((s, i) => {
		const n = `${prefix}${i + 1}`
		out.set(s.id, n)
		s.paths.forEach((p, k) => {
			const at = s.kind === "loop" ? `${n}.` : `${n}${letters[k] ?? String(k + 1)}.`
			out.set(p.id, s.kind === "loop" ? n : `${n}${letters[k] ?? String(k + 1)}`)
			for (const [id, num] of numbering(p.steps, at)) out.set(id, num)
		})
	})
	return out
}

/** The step's name: what the builder called it, or what it does. */
export const titleOf = (step: Step) =>
	step.title ?? eventOf(step.app, step.event)?.label ?? (step.kind === "trigger" ? "Choose a trigger" : "Choose an app and event")

/**
 * The steps whose data this one can use: every step a run has finished before it reaches this one.
 * Inside a path or a loop, that's the steps before the paths or loop step, and the loop itself.
 */
export const earlierSteps = (steps: ReadonlyArray<Step>, id: string): ReadonlyArray<Step> | undefined => {
	for (let i = 0; i < steps.length; i++) {
		const s = steps[i]!
		if (s.id === id) return steps.slice(0, i)
		for (const p of s.paths) {
			const inner = earlierSteps(p.steps, id)
			if (inner !== undefined) return [...steps.slice(0, i), ...(s.kind === "loop" ? [s] : []), ...inner]
		}
	}
	// a path's own conditions read the steps before its paths step
	for (let i = 0; i < steps.length; i++) {
		const s = steps[i]!
		if (s.paths.some((p) => p.id === id)) return steps.slice(0, i)
		for (const p of s.paths) {
			const inner = earlierSteps(p.steps, id)
			if (inner !== undefined) return [...steps.slice(0, i), ...(s.kind === "loop" ? [s] : []), ...inner]
		}
	}
	return undefined
}

/** What a step returns, by path: its last test's output, or the trigger's chosen sample, or the catalog's samples. */
export const outputOf = (step: Step): Readonly<Record<string, string>> => {
	const event = eventOf(step.app, step.event)
	if (event === undefined) return {}
	const sample = event.samples?.find((r) => r.id === step.sample)
	const base = Object.fromEntries(event.outputs.map((o) => [o.path, o.sample]))
	// the record the person chose wins over whatever the last test happened to find
	return { ...base, ...(step.test?.status === "succeeded" ? step.test.output : {}), ...(sample?.values ?? {}) }
}

const TOKEN = /\{\{([^{}.]+)\.([^{}]+)\}\}/gu
/** A value with every `{{step.path}}` replaced by that step's sample output. */
export const resolve = (value: string, steps: ReadonlyArray<Step>) =>
	value.replaceAll(TOKEN, (_all, step: string, path: string) => {
		const found = steps.find((s) => s.id === step)
		return found === undefined ? "" : (outputOf(found)[path] ?? "")
	})
const tokensIn = (value: string) => [...value.matchAll(TOKEN)].map((m) => ({ step: m[1]!, path: m[2]! }))

/** A path's rules in plain words: "Company size is more than 200". */
export const describeConditions = (conditions: string, steps: ReadonlyArray<Step>) => {
	const c = conditionsOf(conditions)
	const words = c.rules
		.filter((r) => r.left !== "" && r.op !== "")
		.map((r) => {
			const left = r.left.replaceAll(TOKEN, (_all, step: string, path: string) => {
				const found = steps.find((s) => s.id === step)
				return eventOf(found?.app ?? "", found?.event ?? "")?.outputs.find((o) => o.path === path)?.label ?? path
			})
			const right = r.right.replaceAll(TOKEN, (_all, _step: string, path: string) => path)
			return `${left} ${operatorLabel(r.op)}${right === "" ? "" : ` ${right}`}`.trim()
		})
	return words.length === 0 ? undefined : words.join(c.match === "all" ? " and " : " or ")
}

/** Whether a rule holds for the sample data. */
export const holds = (conditions: string, steps: ReadonlyArray<Step>) => {
	const c = conditionsOf(conditions)
	const rules = c.rules.filter((r) => r.left !== "" && r.op !== "")
	if (rules.length === 0) return true
	const test = (r: (typeof rules)[number]) => {
		const left = resolve(r.left, steps)
		const right = resolve(r.right, steps)
		switch (r.op) {
			case "equals": return left.toLowerCase() === right.toLowerCase()
			case "not-equals": return left.toLowerCase() !== right.toLowerCase()
			case "contains": return left.toLowerCase().includes(right.toLowerCase())
			case "gt": return Number(left) > Number(right)
			case "lt": return Number(left) < Number(right)
			case "exists": return left.trim() !== ""
			case "missing": return left.trim() === ""
			default: return true
		}
	}
	return c.match === "all" ? rules.every(test) : rules.some(test)
}

/** Why a step can't run yet, in a few words, or undefined when it's ready. */
export const problemOf = (step: Step, all: ReadonlyArray<Step>, connections: ReadonlyArray<Connection>): string | undefined => {
	if (step.disabled) return undefined
	const app = appOf(step.app)
	if (app === undefined) return step.kind === "trigger" ? "Choose a trigger" : "Choose an app"
	const event = app.events.find((e) => e.id === step.event)
	if (event === undefined) return "Choose an event"
	if (app.disabled !== undefined) return "App not allowed"
	if (app.auth) {
		const account = connections.find((c) => c.id === step.account)
		if (account === undefined) return "Choose an account"
		if (account.status === "expired") return "Reconnect the account"
	}
	const empty = event.fields.find((f) => f.required === true && (f.kind === "conditions" ? !conditionsOf(step.fields[f.id] ?? "").rules.some((r) => r.left !== "" && r.op !== "") : (step.fields[f.id] ?? "").trim() === ""))
	if (empty !== undefined) return `Fill in ${empty.label}`
	const earlier = earlierSteps(all, step.id) ?? []
	const known = new Set(earlier.map((s) => s.id))
	const used = Object.values(step.fields).flatMap(tokensIn)
	if (used.some((t) => !known.has(t.step))) return "Uses data that’s gone"
	if (step.kind === "paths" && step.paths.length < 2) return "Add a second path"
	return undefined
}
/** Why a path can't run yet: it has no rule, and it isn't the last (the fallback). */
export const pathProblem = (path: Path, siblings: ReadonlyArray<Path>) => {
	const ruled = conditionsOf(path.conditions).rules.some((r) => r.left !== "" && r.op !== "")
	return ruled || siblings.at(-1)?.id === path.id ? undefined : "Add a rule"
}
/** Every step and path that needs setup, in order, with why. */
export const problemsOf = (steps: ReadonlyArray<Step>, connections: ReadonlyArray<Connection>) => {
	const out: Array<{ readonly step: string; readonly text: string }> = []
	const walk = (sequence: ReadonlyArray<Step>) => {
		for (const s of sequence) {
			const problem = problemOf(s, steps, connections)
			if (problem !== undefined) out.push({ step: s.id, text: problem })
			if (s.disabled) continue
			for (const p of s.paths) {
				const pp = s.kind === "paths" ? pathProblem(p, s.paths) : undefined
				if (pp !== undefined) out.push({ step: p.id, text: pp })
				walk(p.steps)
			}
		}
	}
	walk(steps)
	return out
}

/** The steps with fresh ids, for a copy: `make` is called once per id. */
export const copySteps = (steps: ReadonlyArray<Step>, make: (old: string) => string): ReadonlyArray<Step> =>
	steps.map((s) => ({ ...s, id: make(s.id), test: null, paths: s.paths.map((p) => ({ ...p, id: make(p.id), steps: copySteps(p.steps, make) })) }))
