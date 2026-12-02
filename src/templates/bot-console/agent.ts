import { Schema } from "effect"
import type { AllowList, TaskTool } from "../../agent/AgentPage.ts"

// What a browser agent may do in the bot console. The page's three fixed tools (snapshot, query,
// act) reach every component listed in `allow`; the task tools below are named shortcuts for what
// people ask most. Every action runs through the same `update` a click does, and anything with
// outside impact (sending, paying, taking over a screen) asks the person first.

export const tasks: ReadonlyArray<TaskTool> = [
	{
		name: "bot_console_open_agent",
		title: "Open an agent",
		description: "Open an agent's conversation, with its panel on Overview, Memory or Skills. Agents: chief, inbox, calendar, recruiting, outreach, support, receipts, bills, homes, travel, night.",
		target: { id: "bot-console", action: "RequestedOpenAgent" },
		input: Schema.Struct({ agent: Schema.String, panel: Schema.optional(Schema.Literals(["Overview", "Memory", "Skills"])) }),
	},
	{
		name: "bot_console_message_chief",
		title: "Message the Chief of Staff",
		description: "Send the Chief of Staff a message. Name another agent with @Name to have it ask them. Open its conversation first.",
		target: { id: "bot-console-agent:chief", action: "RequestedSend" },
		input: Schema.Struct({ text: Schema.String }),
	},
	{
		name: "bot_console_new_agent",
		title: "Make an agent",
		description: "Make a new agent with a name, and optionally a color, a shape and its first job. Open the new-agent pane first.",
		target: { id: "bot-console-new-agent", action: "RequestedCreate" },
		input: Schema.Struct({
			name: Schema.String,
			color: Schema.optional(Schema.Literals(["brown", "red", "orange", "amber", "green", "teal", "blue", "purple", "pink", "gray"])),
			shape: Schema.optional(Schema.Literals(["circle", "blob", "square", "pill", "triangle", "hexagon", "cloud", "drop"])),
			job: Schema.optional(Schema.String),
		}),
	},
]

export const allow: AllowList = {
	actions: [
		"BotConsole.*",
		"AgentPage.*",
		"AgentCreate.*",
		"RoutineEditor.*",
		"Approval.*",
		"Composer.*",
		"ComputerView.*",
		"SkillLibrary.*",
		"MemoryViewer.*",
		"ConnectorCard.*",
	],
	tasks: tasks.map((task) => task.name),
}
