import type { TemplateManifest } from "../../../scripts/starters.ts"

export const template = {
	slug: "agent-studio",
	order: 90,
	title: "Agent development environment",
	description: "Run several coding agents at once, each on its own branch: watch them work, review their changes with comments on lines, and ship each through checks to a merge.",
	dir: "agent-studio",
	entry: "AgentStudio",
	screens: [
		{ path: "/", title: "Home", description: "Start a workspace: repository, branch, task, model and effort, Code or Ask. Below, the workspaces that need a look." },
		{ path: "/w/:id", title: "Workspace", description: "The conversation with folded tool calls, changed-file cards and turn footers, the branch strip with checks, Create PR and Merge, and the changes, checks, terminal, browser and files panes." },
		{ path: "/usage", title: "Usage", description: "Spend against the monthly budget, by model and by workspace." },
	],
	backend: { file: "services/Workspaces.ts", service: "Workspaces", sample: "services/seed.ts" },
	remove: ["services/seed.ts, and Workspaces.sample in services/Workspaces.ts, which pretends to be the agents, the worktrees and the code host"],
	preview: { fixtures: ["worst", "empty"] },
} as const satisfies TemplateManifest
