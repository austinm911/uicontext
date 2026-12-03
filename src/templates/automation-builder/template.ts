import type { TemplateManifest } from "../../../scripts/starters.ts"
import type { WorkflowRoute } from "./routes.ts"

export const template = {
	slug: "automation-builder",
	order: 40,
	title: "Workflow builder",
	description: "Connect apps into workflows that run on their own: set up each step through Setup, Configure and Test, branch with rule-based paths, publish versions, and watch, filter and replay every run.",
	dir: "automation-builder",
	entry: "AutomationBuilder",
	screens: [
		{ path: "/", title: "Workflows", description: "Every workflow by folder, with its status, version, last run and owner, and the failed runs nobody has replayed." },
		{ path: "/workflows/:id", title: "Editor", description: "The trigger and steps as a flow diagram, each step's Setup › Configure › Test panel, filter and path rules, Publish and versions." },
		{ path: "/workflows/:id/runs", title: "Workflow runs", description: "One workflow's runs, newest first." },
		{ path: "/workflows/:id/runs/:run", title: "Run", description: "One run's steps with their input and output, to replay or delete." },
		{ path: "/history", title: "Run history", description: "Every run, filtered by outcome, workflow and date, with each step's input, output and why it failed; replay, autoreplay and task usage." },
		{ path: "/templates", title: "Templates", description: "Workflows to start from, by category." },
		{ path: "/connections", title: "Connections", description: "The accounts workflows sign in with: reconnect, disconnect or add one." },
	],
	backend: { file: "services/Workflows.ts", service: "Workflows", sample: "services/seed.ts" },
	remove: ["services/seed.ts, and Workflows.sample in services/Workflows.ts", "The assistant, if your app has none: its panel in pages/workflows/WorkflowPage.ts"],
	// the preview opens a workflow rather than the list
	preview: { props: { route: { _tag: "Workflow", params: { id: "lead-intake" }, search: {} } satisfies WorkflowRoute } },
} as const satisfies TemplateManifest
