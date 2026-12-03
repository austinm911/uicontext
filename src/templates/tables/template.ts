import type { TemplateManifest } from "../../../scripts/starters.ts"

export const template = {
	slug: "tables",
	order: 50,
	title: "Database",
	description: "Linked tables in a typed grid with every field kind, saved views as a table, board, list, calendar or form, and records on their own pages.",
	dir: "tables",
	entry: "Tables",
	screens: [
		{ path: "/", title: "Home", description: "The first table on its first saved view." },
		{ path: "/tables/:table", title: "Table", description: "A typed grid over one table, with the field editor and the docked assistant." },
		{ path: "/tables/:table/views/:view", title: "Saved view", description: "Any saved view: a table, board, list, calendar or intake form." },
		{ path: "/tables/:table/records/:id", title: "Record", description: "One record editable in place, with its linked records as links." },
	],
	backend: { file: "services/Base.ts", service: "Base", sample: "services/seed.ts" },
	remove: ["services/seed.ts, and Base.sample in services/Base.ts", "The assistant, if your app has none: the panel in App.ts and its queries"],
} as const satisfies TemplateManifest
