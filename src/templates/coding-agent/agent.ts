import { Schema } from "effect"
import type { AllowList, TaskTool } from "../../agent/AgentPage.ts"
import { repositories } from "./domain/Session.ts"

// What a browser agent may do in the coding agent app. The page's fixed tools (snapshot, query,
// act) reach every component listed in `allow`; the task tools below are named shortcuts. Answering
// a gate is consequential: a person confirms it in the app's confirmation dialog.

export const tasks: ReadonlyArray<TaskTool> = [
	{
		name: "coding_agent_start_session",
		title: "Start a coding session",
		description: `Start a session: the agent works on the task in the repository. Repositories: ${repositories.join(", ")}.`,
		target: { id: "coding-agent", action: "RequestedStartSession" },
		input: Schema.Struct({ repo: Schema.String, task: Schema.String }),
	},
	{
		name: "coding_agent_open_session",
		title: "Open a session",
		description: "Open a session's workspace by its id, such as reminders, audit or search.",
		target: { id: "coding-agent", action: "RequestedOpenSession" },
		input: Schema.Struct({ id: Schema.String }),
	},
	{
		name: "coding_agent_answer_gate",
		title: "Answer a session's approval",
		description: "Approve or deny the command a session's agent is waiting to run. A person confirms.",
		target: { id: "coding-agent", action: "RequestedAnswerGate" },
		input: Schema.Struct({ session: Schema.String, approve: Schema.Boolean }),
		consequential: true,
	},
]

export const allow: AllowList = {
	actions: [
		"CodingAgent.*",
		"SessionPage.*",
		"NewSessionPage.*",
		"AppShell.*",
		"Approval.*",
		"Composer.*",
		"Diff.*",
		"FileTree.*",
		"FileEditor.*",
		"PullRequestCard.*",
		"ComputerView",
	],
	tasks: tasks.map((task) => task.name),
}
