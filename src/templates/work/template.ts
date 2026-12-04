import type { TemplateManifest } from "../../../scripts/starters.ts"

export const template = {
	slug: "work",
	order: 100,
	title: "Work",
	description: "Hand an agent an outcome: it plans, works in your files, browser and apps, asks before anything goes out, and hands back a file you open, page through and download.",
	dir: "work",
	entry: "WorkTemplate",
	screens: [
		{ path: "/", title: "New task", description: "What you're working on: commands as cards, and a composer with plugins, connectors and Work or Ask." },
		{ path: "/tasks/:task", title: "Task", description: "The conversation with each run folded into \"Worked for\", approvals and app permissions, beside Progress, Outputs and Context, the browser, or the file in its viewer." },
		{ path: "/scheduled", title: "Scheduled", description: "Recurring tasks as plain sentences: when they last ran and run next, pause, run now and delete." },
	],
	backend: { file: "services/Work.ts", service: "Work", sample: "services/seed.ts" },
	remove: ["services/seed.ts, and Work.sample in services/Work.ts, which simulates the agent's runs", "components/SamplePage.ts, which draws the sample sites (a real backend shows the live page)"],
	preview: { fixtures: ["worst", "empty"] },
} as const satisfies TemplateManifest
