import { Schema } from "effect"
import type { AllowList, TaskTool } from "../../agent/AgentPage.ts"

// What a browser agent may do in the personal assistant. The page's fixed tools (snapshot, query,
// act) reach every component listed in `allow`; the task tools are named shortcuts. Approvals are
// consequential: an agent can open them, and a person answers.

export const tasks: ReadonlyArray<TaskTool> = [
	{
		name: "personal_assistant_open",
		title: "Open a task or an assistant",
		description: "Open a task by its id, or an assistant's tasks by its id: main, accounts, purchasing, email, reports, payroll, personal.",
		target: { id: "personal-assistant", action: "RequestedOpen" },
		input: Schema.Struct({ task: Schema.optional(Schema.String), assistant: Schema.optional(Schema.String) }),
	},
	{
		name: "personal_assistant_start_task",
		title: "Start a task",
		description: "Give an assistant a task in plain words. Open the new-task page first.",
		target: { id: "personal-assistant-new-task", action: "RequestedTask" },
		input: Schema.Struct({ assistant: Schema.String, text: Schema.String }),
	},
]

export const allow: AllowList = {
	actions: [
		"PersonalAssistant.*",
		"TaskPage.*",
		"NewTaskPage.*",
		"AppShell.*",
		"Approval.*",
		"Composer.*",
		"Menu.*",
	],
	tasks: tasks.map((task) => task.name),
}
