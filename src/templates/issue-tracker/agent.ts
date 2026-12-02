import { Schema } from "effect"
import type { AllowList, TaskTool } from "../../agent/AgentPage.ts"

// What a browser agent may do in the issue tracker. The page's three fixed tools (snapshot, query,
// act) reach every component listed in `allow`; the task tools below are named shortcuts for the
// things people ask an agent most. Every action runs through the same `update` a click does.

export const tasks: ReadonlyArray<TaskTool> = [
	{
		name: "issue_tracker_create_issue",
		title: "Create an issue",
		description: "Create an issue in the tracker. Status is started, planned or done; priority high, normal or low; assignee maya, elliot or noor.",
		target: { id: "issue-tracker-issues", action: "RequestedCreateIssue" },
		input: Schema.Struct({
			title: Schema.String,
			status: Schema.optional(Schema.String),
			priority: Schema.optional(Schema.String),
			assignee: Schema.optional(Schema.String),
		}),
	},
	{
		name: "issue_tracker_open_issue",
		title: "Open an issue",
		description: "Open an issue's page by its number, such as 42 for ENG-42.",
		target: { id: "issue-tracker", action: "RequestedOpenIssue" },
		input: Schema.Struct({ id: Schema.String }),
	},
	{
		name: "issue_tracker_open_view",
		title: "Show a saved view",
		description: "Show a saved view: all, mine, triage or board.",
		target: { id: "issue-tracker", action: "RequestedOpenView" },
		input: Schema.Struct({ view: Schema.String }),
	},
]

export const allow: AllowList = {
	actions: [
		"IssueTracker.*",
		"IssuesPage.*",
		"AppShell.*",
		"List.*",
		"Board.*",
		"ViewToolbar.*",
		"Detail.*",
	],
	tasks: tasks.map((task) => task.name),
}
