import type { TemplateManifest } from "../../../scripts/starters.ts"

export const template = {
	slug: "issue-tracker",
	order: 20,
	title: "Issue tracker",
	description: "Triage issues with the keyboard in saved views, move work across a board, and discuss any issue on its own page.",
	dir: "issue-tracker",
	entry: "IssueTracker",
	screens: [
		{ path: "/", title: "Issues", description: "The first saved view, grouped by status. j/k to move, c to create, ⌘K to jump." },
		{ path: "/views/:view", title: "Saved view", description: "Any saved view as a list or a board, with its filter, sort, grouping and fields." },
		{ path: "/issues/:id", title: "Issue", description: "One issue: fields edited in place, a description that saves as you type, history and comments." },
	],
	backend: { file: "services/Issues.ts", service: "Issues", sample: "services/seed.ts" },
	remove: ["services/seed.ts, and Issues.sample in services/Issues.ts", "The saved views you don’t want in services/seed.ts", "Board support: drop \"board\" from the layouts in pages/IssuesPage.ts"],
} as const satisfies TemplateManifest
