import type { TemplateManifest } from "../../../scripts/starters.ts"

export const template = {
	slug: "whiteboard",
	order: 150,
	title: "Whiteboard",
	description: "Think together on an infinite board: hand-drawn shapes and arrows that stay attached, sticky notes, frames that present as slides, live cursors to follow, and an assistant that drafts diagrams.",
	dir: "whiteboard",
	entry: "Whiteboard",
	screens: [
		{ path: "/", title: "Retro", description: "A team's sprint retro: notes in frames, votes, and a release flowchart." },
		{ path: "/boards/checkout", title: "User flow", description: "A sketched checkout flow, screen by screen, with a note asking for a change." },
	],
	backend: { file: "services/Boards.ts", service: "Boards", sample: "services/seed.ts" },
	remove: ["services/seed.ts, and Boards.sample in services/Boards.ts"],
} as const satisfies TemplateManifest
