import type { FlowStep } from "../../../../src/kit/FlowDiagram.ts"

// A lead-intake workflow: a form, a filter, paths by company size, a loop, and a step turned off.
export const leadSteps: ReadonlyArray<FlowStep> = [
	{ id: "form", kind: "trigger", title: "New form response", app: "Forms", status: "ready" },
	{ id: "filter", kind: "filter", title: "Only continue if Email exists", app: "Filter", status: "ready" },
	{
		id: "size", kind: "paths", title: "Split by company size", app: "Paths", status: "ready",
		paths: [
			{
				id: "big", label: "Large company", condition: "Company size is more than 200", status: "ready",
				steps: [
					{ id: "contact", kind: "action", title: "Create contact", app: "Pipeline CRM", status: "ready" },
					{ id: "notify", kind: "action", title: "Send channel message", app: "Team Chat", status: "attention", statusText: "Fill in Message" },
				],
			},
			{
				id: "rest", label: "Everyone else", condition: "When no other path matches", status: "ready",
				steps: [
					{ id: "reply", kind: "action", title: "Send email", app: "Mail", status: "error", statusText: "Reconnect the account" },
				],
			},
		],
	},
	{
		id: "each", kind: "loop", title: "Loop over the products they chose", app: "Looping", status: "ready",
		paths: [{ id: "body", label: "For each item", steps: [{ id: "task", kind: "action", title: "Create task", app: "Task Board", status: "ready" }] }],
	},
	{ id: "log", kind: "action", title: "Add row", app: "Sheets", disabled: true },
]
