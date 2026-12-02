import { Schema } from "effect"
import type { Actor } from "../../domain/Actor.ts"
import type { RunStep, RunSummary } from "../../kit/Runs.ts"
import type { ThreadMessage } from "../../kit/Thread.ts"
import type { ProposedChange } from "../AssistantPanel.ts"

export const Step = Schema.Struct({
	id: Schema.String,
	kind: Schema.Literals(["trigger", "action"]),
	app: Schema.String,
	event: Schema.String,
	mapping: Schema.String,
	tested: Schema.Boolean,
})
export type Step = typeof Step.Type

export const apps = [
	{ value: "forms", label: "Forms", events: [{ value: "submission", label: "New form submission" }] },
	{ value: "directory", label: "Directory", events: [{ value: "create", label: "Create contact" }, { value: "update", label: "Update contact" }] },
	{ value: "chat", label: "Team chat", events: [{ value: "message", label: "Notify the team" }, { value: "direct", label: "Send direct message" }] },
] as const
export const appOf = (step: Step) => apps.find(({ value }) => value === step.app)
export const titleOf = (step: Step) => appOf(step)?.events.find(({ value }) => value === step.event)?.label ?? "Choose an event"
export const configured = (step: Step) => step.event !== "" && step.mapping.trim() !== ""

export const initialSteps: ReadonlyArray<Step> = [
	{ id: "form", kind: "trigger", app: "forms", event: "submission", mapping: "Website inquiries", tested: true },
	{ id: "contact", kind: "action", app: "directory", event: "create", mapping: "{{form.email}}", tested: false },
	{ id: "notify", kind: "action", app: "chat", event: "message", mapping: "#new-accounts", tested: false },
]

export const seedRuns: ReadonlyArray<RunSummary> = [
	{ id: "run-seed-2", title: "New lead intake", status: "failed", startedAt: "2026-11-30T13:42:00Z", durationMs: 1610, can: [], trigger: "Test", reason: "The example input doesn’t have an email." },
	{ id: "run-seed-1", title: "New lead intake", status: "succeeded", startedAt: "2026-11-30T12:05:00Z", durationMs: 930, can: [], trigger: "Test" },
]

export const seedSteps: Readonly<Record<string, ReadonlyArray<RunStep>>> = {
	"run-seed-2": [
		{ id: "form", title: "New form submission", status: "succeeded", output: '{ "source": "website" }' },
		{ id: "contact", title: "Create contact", status: "failed", output: '{ "error": "Missing email" }' },
		{ id: "notify", title: "Notify the team", status: "skipped" },
	],
	"run-seed-1": [
		{ id: "form", title: "New form submission", status: "succeeded", output: '{ "email": "iris@morrow.example" }' },
		{ id: "contact", title: "Create contact", status: "succeeded" },
		{ id: "notify", title: "Notify the team", status: "succeeded" },
	],
}

export const builder: Actor = { id: "maya", name: "Maya Chen", kind: "person" }
export const assistant: Actor = { id: "relay-assistant", name: "Relay", kind: "agent" }

export const assistantGreeting: ReadonlyArray<ThreadMessage> = [
	{ id: "ask-0", actor: builder, at: "2026-11-30T13:40:00Z", body: "Make sure sales hears about every new lead, and stop contacts failing when there's no email." },
	{ id: "answer-0", actor: assistant, at: "2026-11-30T13:40:00Z", reasoning: { seconds: 5 },
		body: "The last test failed because the inquiry had only a work email. I'd fall back to it, and post new leads where sales reads them." },
]

// Each proposal changes one step's mapping; accepting applies `after`, undo restores `before`.
export const proposals: ReadonlyArray<ProposedChange> = [
	{
		id: "fallback-email", title: "Fall back to the work email", status: "proposed",
		target: { id: "contact", label: "Step 2 · Create contact" },
		change: { _tag: "Diff", kind: "code", before: "{{form.email}}", after: "{{form.email ?? form.work_email}}" },
	},
	{
		id: "sales-channel", title: "Post new leads in #sales", status: "proposed",
		target: { id: "notify", label: "Step 3 · Notify the team" },
		change: { _tag: "Diff", kind: "code", before: "#new-accounts", after: "#sales" },
	},
]
