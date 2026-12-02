import { Schema } from "effect"
import type { AllowList, TaskTool } from "../../agent/AgentPage.ts"

// What a browser agent may do in the workflow builder. The page's three fixed tools (snapshot,
// query, act) reach every component listed in `allow`; the task tools below are named shortcuts for
// the things people ask an agent most. Every action runs through the same `update` a click does.

export const tasks: ReadonlyArray<TaskTool> = [
	{
		name: "automation_builder_open_workflow",
		title: "Open a workflow",
		description: "Open a workflow's editor by its id: lead-intake, pipeline-digest or churn-alert.",
		target: { id: "automation-builder", action: "RequestedOpenWorkflow" },
		input: Schema.Struct({ id: Schema.String }),
	},
	{
		name: "automation_builder_open_runs",
		title: "Open a workflow's run history",
		description: "Open the run history of a workflow by its id.",
		target: { id: "automation-builder", action: "RequestedOpenRuns" },
		input: Schema.Struct({ id: Schema.String }),
	},
	{
		name: "automation_builder_new_workflow",
		title: "Create a workflow",
		description: "Create a draft workflow and open its editor.",
		target: { id: "workflows", action: "ClickedNewWorkflow" },
		input: Schema.Struct({}),
	},
]

export const allow: AllowList = {
	actions: [
		"AutomationBuilder.*",
		"WorkflowsPage.*",
		"WorkflowPage.*",
		"RunsPage.*",
		"AppShell.*",
		"WorkflowCanvas.*",
		"StepConfigurator.*",
		"RunHistory.*",
		"RunDetail.*",
		"AssistantPanel.*",
	],
	tasks: tasks.map((task) => task.name),
}
