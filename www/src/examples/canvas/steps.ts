import type { CanvasStep } from "../../../../src/kit/Canvas.ts"

// A lead-intake workflow: a form, a filter, paths by company size, a loop, and a step turned off.
export const leadSteps: ReadonlyArray<CanvasStep> = [
	{ id: "form", kind: "trigger", title: "New form response", app: "Forms", picture: { emoji: "▤" }, status: "ready" },
	{ id: "filter", kind: "filter", title: "Only continue if Email exists", app: "Filter", picture: { emoji: "⏚" }, status: "ready" },
	{
		id: "size", kind: "paths", title: "Split by company size", app: "Paths", picture: { emoji: "⑂" }, status: "ready",
		paths: [
			{
				id: "big", label: "Large company", condition: "Company size is more than 200", status: "ready",
				steps: [
					{ id: "contact", kind: "action", title: "Create contact", app: "Pipeline CRM", picture: { emoji: "◆" }, status: "ready" },
					{ id: "notify", kind: "action", title: "Send channel message", app: "Team Chat", picture: { emoji: "#" }, status: "attention", statusText: "Fill in Message" },
				],
			},
			{
				id: "rest", label: "Everyone else", condition: "When no other path matches", status: "ready",
				steps: [
					{ id: "reply", kind: "action", title: "Send email", app: "Mail", picture: { emoji: "✉" }, status: "error", statusText: "Reconnect the account" },
				],
			},
		],
	},
	{
		id: "each", kind: "loop", title: "Loop over the products they chose", app: "Looping", picture: { emoji: "↻" }, status: "ready",
		paths: [{ id: "body", label: "For each item", steps: [{ id: "task", kind: "action", title: "Create task", app: "Task Board", picture: { emoji: "☐" }, status: "ready" }] }],
	},
	{ id: "log", kind: "action", title: "Add row", app: "Sheets", picture: { emoji: "▦" }, disabled: true },
]
