export const starters = {
	"issue-tracker": {
		title: "Issue tracker",
		description: "Triage issues in a grouped list, move work across a board, and edit the details.",
		entry: "IssueTracker",
	},
	"doc-workspace": {
		title: "Doc workspace",
		description: "Write pages in a nested tree, move blocks by their handles, keep a database inside a page, and discuss the text in comments.",
		entry: "DocWorkspace",
	},
	"automation-builder": {
		title: "Automation builder",
		description: "Build a trigger-to-action workflow, map inputs, and inspect test runs.",
		entry: "AutomationBuilder",
	},
	"tables": {
		title: "Tables",
		description: "Manage contacts and companies with an editable grid, saved views, and record details.",
		entry: "Tables",
	},
	"coding-agent-workspace": {
		title: "Coding agent workspace",
		description: "Assign work in sessions, review changed files, inspect test failures, and approve a revision.",
		entry: "CodingWorkspace",
	},
	"personal-assistant": {
		title: "Personal assistant",
		description: "Read a morning brief, ask about your day, organize tasks, and review proposed actions.",
		entry: "PersonalAssistant",
	},
	"team-assistant": {
		title: "Team assistant",
		description: "Channels and threads where a team mentions its agent, approves its changes, and tunes its settings.",
		entry: "TeamAssistant",
	},
} as const

export const starterSource = (file: string) => `src/blocks/starters/${file}.ts`
