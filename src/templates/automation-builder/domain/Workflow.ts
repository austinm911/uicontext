import { Query } from "@effect/ui"
import { Schema } from "effect"
import { ProposedChange } from "../../../blocks/AssistantPanel.ts"
import type { Actor } from "../../../domain/Actor.ts"
import { RunStep, RunSummary } from "../../../kit/Runs.ts"
import { ThreadMessage } from "../../../kit/Thread.ts"

// The workflow builder's nouns: a workflow is a trigger and the steps after it; a run is one
// execution of it, made of steps. The apps and their events are configuration the app owns; add
// yours here and the step picker offers them.

export const Step = Schema.Struct({
	id: Schema.String,
	kind: Schema.Literals(["trigger", "action"]),
	app: Schema.String,
	event: Schema.String,
	mapping: Schema.String,
	tested: Schema.Boolean,
})
export type Step = typeof Step.Type

export const WorkflowStatus = Schema.Literals(["draft", "on", "off"])
export type WorkflowStatus = typeof WorkflowStatus.Type
export const statusLabel: Readonly<Record<WorkflowStatus, string>> = { draft: "Draft", on: "On", off: "Off" }

export const Workflow = Schema.Struct({
	id: Schema.String,
	title: Schema.String,
	description: Schema.String,
	status: WorkflowStatus,
	steps: Schema.Array(Step),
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
})
export type WorkflowSummary = typeof WorkflowSummary.Type

/** One run with its steps, for the run's detail. */
export const RunRecord = Schema.Struct({ run: RunSummary, steps: Schema.Array(RunStep) })
export type RunRecord = typeof RunRecord.Type

/** The assistant beside a workflow: what was said, and the changes it proposes to the steps. */
export const AssistantState = Schema.Struct({ messages: Schema.Array(ThreadMessage), changes: Schema.Array(ProposedChange) })
export type AssistantState = typeof AssistantState.Type

/** A step's test: whether it ran with sample data, and what it returned. */
export const StepTest = Schema.Struct({ ok: Schema.Boolean, output: Schema.String })
export type StepTest = typeof StepTest.Type

export class WorkflowNotFound extends Schema.TaggedError<WorkflowNotFound>()("WorkflowNotFound", { id: Schema.String }) {}

export const WorkflowsTag = Query.Tag("automation-builder/workflows")
export const RunsTag = Query.Tag("automation-builder/runs")
export const AssistantTag = Query.Tag("automation-builder/assistant")

export const apps = [
	{ value: "forms", label: "Forms", trigger: true, events: [{ value: "submission", label: "New form submission" }] },
	{ value: "schedule", label: "Schedule", trigger: true, events: [{ value: "weekly", label: "Every week" }, { value: "daily", label: "Every day" }] },
	{ value: "directory", label: "Directory", trigger: false, events: [{ value: "create", label: "Create contact" }, { value: "update", label: "Update contact" }] },
	{ value: "chat", label: "Team chat", trigger: false, events: [{ value: "message", label: "Notify the team" }, { value: "direct", label: "Send direct message" }] },
] as const
export const appOf = (step: Step) => apps.find(({ value }) => value === step.app)
export const appsFor = (kind: Step["kind"]) => apps.filter((app) => app.trigger === (kind === "trigger"))
export const titleOf = (step: Step) => appOf(step)?.events.find(({ value }) => value === step.event)?.label ?? "Choose an event"
export const configured = (step: Step) => step.event !== "" && step.mapping.trim() !== ""
/** What the step's one field asks for. */
export const fieldLabel = (step: Step) =>
	step.kind === "trigger" ? (step.app === "schedule" ? "When" : "Form") : step.app === "chat" ? (step.event === "direct" ? "Person" : "Channel") : "Email"

/** The person building, and the builder's assistant. With sign-in, `builder` comes from the session. */
export const builder: Actor = { id: "maya", name: "Maya Chen", kind: "person" }
export const assistant: Actor = { id: "relay-assistant", name: "Relay", kind: "agent" }
