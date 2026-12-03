import type { TemplateManifest } from "../../../scripts/starters.ts"

export const template = {
	slug: "bot-console",
	order: 130,
	title: "Bot console",
	description: "A messaging app where every contact is an agent with a job: status lines, a live screen to take over, routines, and cards that wait for your OK.",
	dir: "bot-console",
	entry: "BotConsole",
	screens: [
		{ path: "/", title: "Agents", description: "Every agent as a conversation with its latest status, beside the newest one. On a phone, pinned faces over the list." },
		{ path: "/agents/:agent", title: "Conversation", description: "Messages, files, events and approval cards, beside the agent's screen, routines, memory and skills." },
		{ path: "/agents/:agent/routines/:routine", title: "Routine", description: "Turn a routine on or off, edit what it does and when, test it and read its runs." },
		{ path: "/agents/:agent/memory", title: "Memory", description: "What the agent remembers, to correct, forget or approve." },
		{ path: "/agents/:agent/skills", title: "Skills", description: "What the agent knows how to do, to turn on, accept or remove." },
		{ path: "/new", title: "New agent", description: "Pick a face and a name, or start from a suggested job." },
		{ path: "/plugins", title: "Plugins", description: "The apps every agent can work in." },
	],
	backend: { file: "services/Agents.ts", service: "Agents", sample: "services/seed.ts" },
	remove: ["services/seed.ts, and Agents.sample in services/Agents.ts", "domain/screen.ts, which draws the sample screen (real frames arrive as image URLs)"],
} as const satisfies TemplateManifest
