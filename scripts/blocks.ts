export const blocks = {
	"issue-workspace": {
		title: "Issue workspace",
		description: "Search and triage issues, then edit a record beside the list.",
		source: "src/blocks/IssueWorkspace.ts",
		uses: ["form-controls", "detail"],
	},
	"automation-runs": {
		title: "Automation runs",
		description: "Find failed runs, inspect step outputs, and replay an execution.",
		source: "src/blocks/AutomationRuns.ts",
		uses: ["runs", "steps", "form-controls"],
	},
	dashboard: {
		title: "Dashboard",
		description: "Key numbers, recurring revenue, customers by plan and support load, scoped by one range control.",
		source: "src/blocks/Dashboard.ts",
		uses: ["stat", "area-chart", "pie-chart", "bar-chart", "segmented-control"],
	},
	"agent-workspace": {
		title: "Agent workspace",
		description: "Send instructions and review an agent’s proposed action in the same workspace.",
		source: "src/blocks/AgentWorkspace.ts",
		uses: ["thread", "composer", "approval"],
	},
	"assistant-panel": {
		title: "Assistant panel",
		description: "Ask an assistant beside your work, and accept or undo the changes it proposes.",
		source: "src/blocks/AssistantPanel.ts",
		uses: ["thread", "composer", "diff", "suggest"],
	},
} as const
