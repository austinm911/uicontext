import type { TemplateManifest } from "../../../scripts/starters.ts"

export const template = {
	slug: "doc-workspace",
	order: 30,
	title: "Doc workspace",
	description: "Write pages in a nested tree, move blocks by their handles, keep a database inside a page, and discuss the text in comments.",
	dir: "doc-workspace",
	entry: "DocWorkspace",
	screens: [
		{ path: "/", title: "Start page", description: "The workspace’s start page, the first thing people open." },
		{ path: "/pages/:id", title: "Page", description: "Blocks with handles and `/`, an inline database, comments on a phrase, sharing, and the pages that link here." },
		{ path: "/trash", title: "Trash", description: "Trashed pages with their subpages, to restore or delete for good." },
		{ path: "/today", title: "Today", description: "Today’s note, made the first time you open it." },
	],
	backend: { file: "services/Docs.ts", service: "Docs", sample: "services/seed.ts" },
	remove: ["services/seed.ts, and Docs.sample in services/Docs.ts", "The trash, if pages delete at once: pages/trash/TrashPage.ts and the Trash route"],
} as const satisfies TemplateManifest
