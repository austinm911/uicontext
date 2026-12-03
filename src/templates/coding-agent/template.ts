import type { TemplateManifest } from "../../../scripts/starters.ts"

export const template = {
	slug: "coding-agent-workspace",
	order: 90,
	title: "Coding agent",
	description: "Run coding sessions with a plan, an editor, a terminal and a browser, approve what the agent asks, and review its pull request.",
	dir: "coding-agent",
	entry: "CodingAgent",
	screens: [
		{ path: "/", title: "Sessions", description: "Every session, grouped by what needs you, what’s working and what’s done." },
		{ path: "/sessions/new", title: "New session", description: "Pick a repository and describe the task, or start from a suggestion." },
		{ path: "/sessions/:id", title: "Session", description: "The timeline with its approval gate, plan and tool calls, beside resizable editor, changes, terminal, tests and browser panes." },
		{ path: "/sessions/:id/pull-request", title: "Pull request", description: "The pull request card with every changed file’s diff, to approve the revision." },
	],
	backend: { file: "services/Sessions.ts", service: "Sessions", sample: "services/seed.ts" },
	remove: ["services/seed.ts, and Sessions.sample in services/Sessions.ts, which simulates the agent’s work"],
} as const satisfies TemplateManifest
