import type { TemplateManifest } from "../../../scripts/starters.ts"

export const template = {
	slug: "personal-assistant",
	order: 100,
	title: "Personal assistant",
	description: "Assistants that each own task threads: describe a problem, watch the plan tick while the assistant works in its browser, and approve the outcome.",
	dir: "personal-assistant",
	entry: "PersonalAssistant",
	screens: [
		{ path: "/", title: "Workspace", description: "Assistants with their tasks, starred first, beside the newest task. On a phone, the assistants." },
		{ path: "/assistants/:assistant", title: "Assistant", description: "One assistant's tasks; on a wide screen, its newest task." },
		{ path: "/tasks/:task", title: "Task", description: "The request, the plan as a live checklist, the outcome and approvals, beside the browser and files." },
		{ path: "/new", title: "New task", description: "Pick an assistant and describe the problem; it restates the job and starts." },
	],
	backend: { file: "services/Assistants.ts", service: "Assistants", sample: "services/seed.ts" },
	remove: ["services/seed.ts, and Assistants.sample in services/Assistants.ts", "components/SamplePage.ts, which draws the sample sites (a real backend shows the live page)"],
} as const satisfies TemplateManifest
