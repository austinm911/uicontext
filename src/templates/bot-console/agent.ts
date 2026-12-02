import { Schema } from "effect"
import type { AllowList, TaskTool } from "../../agent/AgentPage.ts"

// What a browser agent may do in the bot console. The page's three fixed tools (snapshot, query,
// act) reach every component listed in `allow`; the task tools below are named shortcuts for what
// people ask an agent most. Every action runs through the same `update` a click does.

export const tasks: ReadonlyArray<TaskTool> = [
	{
		name: "bot_console_open_bot",
		title: "Open a bot",
		description: "Open one of a bot's pages: Chat, Skills, Routines, Memory, MemoryImport or Settings. Bots: scout, ledger, relay.",
		target: { id: "bot-console", action: "RequestedOpenBot" },
		input: Schema.Struct({ bot: Schema.String, page: Schema.optional(Schema.String) }),
	},
	{
		name: "bot_console_make_primary",
		title: "Make a bot primary",
		description: "Make a bot the workspace's primary bot.",
		target: { id: "bot-console", action: "RequestedPrimary" },
		input: Schema.Struct({ bot: Schema.String }),
	},
	{
		name: "bot_console_message_scout",
		title: "Message Scout",
		description: "Send Scout, the research bot, a message. Open its chat first.",
		target: { id: "bot-console-chat:scout", action: "RequestedSend" },
		input: Schema.Struct({ text: Schema.String }),
	},
	{
		name: "bot_console_import_memories",
		title: "Import memories into Scout",
		description: "Import memories into Scout from text, one memory per line. Open Scout's memory import page first.",
		target: { id: "bot-console-import:scout", action: "RequestedImport" },
		input: Schema.Struct({ text: Schema.String }),
	},
]

export const allow: AllowList = {
	actions: [
		"BotConsole.*",
		"BotChat.*",
		"MemoryImport.*",
		"AppShell.*",
		"Composer.*",
		"ComputerView.*",
		"SkillLibrary.*",
		"RoutineCard.*",
		"MemoryViewer.*",
		"SettingList.*",
	],
	tasks: tasks.map((task) => task.name),
}
