import type { TemplateManifest } from "../../../scripts/starters.ts"
import type { WorkflowRoute } from "./routes.ts"

export const template = {
	slug: "automation-builder",
	order: 40,
	title: "Workflow builder",
	description: "Build trigger-to-action workflows on a canvas, map fields with sample data, test a run, replay history, and let an assistant propose changes.",
	dir: "automation-builder",
	entry: "AutomationBuilder",
	screens: [
		{ path: "/", title: "Workflows", description: "Every workflow with its status and last run, and a button to start a new one." },
		{ path: "/workflows/:id", title: "Editor", description: "The canvas with its trigger and steps, step setup with field mapping, and the docked assistant." },
		{ path: "/workflows/:id/runs", title: "Run history", description: "Every run of the workflow, newest first." },
		{ path: "/workflows/:id/runs/:run", title: "Run", description: "One run’s steps with their input and output, to replay or delete." },
	],
	backend: { file: "services/Workflows.ts", service: "Workflows", sample: "services/seed.ts" },
	remove: ["services/seed.ts, and Workflows.sample in services/Workflows.ts", "The assistant, if your app has none: its panel in pages/workflows/WorkflowPage.ts"],
	// the preview opens a workflow rather than the list
	preview: { props: { route: { _tag: "Workflow", params: { id: "lead-intake" }, search: {} } satisfies WorkflowRoute } },
} as const satisfies TemplateManifest
