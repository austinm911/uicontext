import type { ProposedChange } from "../../../blocks/AssistantPanel.ts"
import type { RunStep, RunSummary } from "../../../kit/Runs.ts"
import type { ThreadMessage } from "../../../kit/Thread.ts"
import { assistant, builder, type Workflow } from "../domain/Workflow.ts"

// The sample workspace the in-memory service starts from: three workflows, their test runs, and
// what the assistant has proposed. Delete this file once your backend serves real workflows.

export const seedWorkflows: ReadonlyArray<Workflow> = [
	{
		id: "lead-intake", title: "New lead intake", description: "Capture inquiries and notify the sales team.", status: "draft",
		steps: [
			{ id: "form", kind: "trigger", app: "forms", event: "submission", mapping: "Website inquiries", tested: true },
			{ id: "contact", kind: "action", app: "directory", event: "create", mapping: "{{form.email}}", tested: false },
			{ id: "notify", kind: "action", app: "chat", event: "message", mapping: "#new-accounts", tested: false },
		],
	},
	{
		id: "pipeline-digest", title: "Weekly pipeline digest", description: "Post the week’s new deals to the sales channel every Monday.", status: "on",
		steps: [
			{ id: "weekly", kind: "trigger", app: "schedule", event: "weekly", mapping: "Mondays at 9:00", tested: true },
			{ id: "post", kind: "action", app: "chat", event: "message", mapping: "#sales", tested: true },
		],
	},
	{
		id: "churn-alert", title: "Churn alert", description: "Tell the account owner when a customer answers the cancellation survey.", status: "off",
		steps: [
			{ id: "survey", kind: "trigger", app: "forms", event: "submission", mapping: "Cancellation survey", tested: true },
			{ id: "update", kind: "action", app: "directory", event: "update", mapping: "{{form.email}}", tested: true },
			{ id: "owner", kind: "action", app: "chat", event: "direct", mapping: "", tested: false },
		],
	},
]

export const seedRuns: Readonly<Record<string, ReadonlyArray<RunSummary>>> = {
	"lead-intake": [
		{ id: "run-seed-2", title: "New lead intake", status: "failed", startedAt: "2026-11-30T13:42:00Z", durationMs: 1610, can: ["replay", "replayFromStart", "delete"], trigger: "Test", reason: "The example input doesn’t have an email." },
		{ id: "run-seed-1", title: "New lead intake", status: "succeeded", startedAt: "2026-11-30T12:05:00Z", durationMs: 930, can: ["replayFromStart", "delete"], trigger: "Test" },
	],
	"pipeline-digest": [
		{ id: "run-digest-3", title: "Weekly pipeline digest", status: "succeeded", startedAt: "2026-11-30T09:00:00Z", durationMs: 2140, can: ["replayFromStart", "delete"], trigger: "Schedule" },
		{ id: "run-digest-2", title: "Weekly pipeline digest", status: "succeeded", startedAt: "2026-11-23T09:00:00Z", durationMs: 1980, can: ["replayFromStart", "delete"], trigger: "Schedule" },
		{ id: "run-digest-1", title: "Weekly pipeline digest", status: "succeeded", startedAt: "2026-11-16T09:00:00Z", durationMs: 2310, can: ["replayFromStart", "delete"], trigger: "Schedule" },
	],
	"churn-alert": [],
}

export const seedRunSteps: Readonly<Record<string, ReadonlyArray<RunStep>>> = {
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
	...Object.fromEntries(["run-digest-3", "run-digest-2", "run-digest-1"].map((id) => [id, [
		{ id: "weekly", title: "Every week", status: "succeeded" as const, output: '{ "week": 48 }' },
		{ id: "post", title: "Notify the team", status: "succeeded" as const, output: '{ "channel": "#sales", "deals": 6 }' },
	]])),
}

export const seedConversations: Readonly<Record<string, ReadonlyArray<ThreadMessage>>> = {
	"lead-intake": [
		{ id: "ask-0", actor: builder, at: "2026-11-30T13:40:00Z", body: "Make sure sales hears about every new lead, and stop contacts failing when there's no email." },
		{ id: "answer-0", actor: assistant, at: "2026-11-30T13:40:00Z", reasoning: { seconds: 5 },
			body: "The last test failed because the inquiry had only a work email. I'd fall back to it, and post new leads where sales reads them." },
	],
}

// Each proposal changes one step's mapping; accepting applies `after`, undo restores `before`.
export const seedProposals: Readonly<Record<string, ReadonlyArray<ProposedChange>>> = {
	"lead-intake": [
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
	],
}
