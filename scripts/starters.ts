export const starters = {
	"issue-tracker": {
		title: "Issue tracker",
		description: "Triage issues in a grouped list, move work across a board, and edit the details.",
		entry: "IssueTracker",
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
} as const

export const starterSource = (file: string) => `src/blocks/starters/${file}.ts`
