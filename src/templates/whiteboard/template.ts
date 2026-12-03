import type { TemplateManifest } from "../../../scripts/starters.ts"

export const template = {
	slug: "whiteboard",
	order: 150,
	title: "Whiteboard",
	description: "Run a team board: sticky notes, pens and shapes, connectors that follow what they join, frames per section, a minimap, and everyone's cursors.",
	dir: "whiteboard",
	entry: "Whiteboard",
	screens: [
		{ path: "/", title: "Board", description: "The team's retro board with its sections, notes, a flowchart and the people on it." },
	],
	backend: { file: "services/Boards.ts", service: "Boards", sample: "services/seed.ts" },
	remove: ["services/seed.ts, and Boards.sample in services/Boards.ts"],
} as const satisfies TemplateManifest
