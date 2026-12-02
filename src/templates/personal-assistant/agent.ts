import { Schema } from "effect"
import type { AllowList, TaskTool } from "../../agent/AgentPage.ts"

// What a browser agent may do in the personal assistant. The page's fixed tools (snapshot, query,
// act) reach every component listed in `allow`; the task tools are named shortcuts. Approvals are
// consequential: an agent names the proposal's digest, and a person confirms.

export const tasks: ReadonlyArray<TaskTool> = [
	{
		name: "personal_assistant_open",
		title: "Open a page",
		description: "Open a page of the personal assistant: today, chat, tasks or approvals.",
		target: { id: "personal-assistant", action: "RequestedOpenPage" },
		input: Schema.Struct({ page: Schema.Literals(["today", "chat", "tasks", "approvals"]) }),
	},
	{
		name: "personal_assistant_ask",
		title: "Ask the assistant",
		description: "Ask the assistant about the person's day, calendar or tasks. Works on Today and Chat.",
		target: { id: "personal-assistant-chat", action: "RequestedAsk" },
		input: Schema.Struct({ text: Schema.String }),
	},
	{
		name: "personal_assistant_add_task",
		title: "Add a task",
		description: "Add a task to the person's list. Works on the Tasks page.",
		target: { id: "personal-assistant-tasks", action: "RequestedAddTask" },
		input: Schema.Struct({ title: Schema.String }),
	},
]

export const allow: AllowList = {
	actions: [
		"PersonalAssistant.*",
		"AssistantChat.*",
		"TasksPage.*",
		"AppShell.*",
		"Approval.*",
		"Composer.*",
		"Thread",
		"Summary",
	],
	tasks: tasks.map((task) => task.name),
}
