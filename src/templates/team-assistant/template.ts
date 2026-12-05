import type { TemplateManifest } from "../../../scripts/starters.ts"

export const template = {
	slug: "team-assistant",
	order: 110,
	title: "Team assistant",
	description: "A team’s agent in its channels and threads. Mention it, watch it reply, and approve its changes.",
	dir: "team-assistant",
	entry: "TeamAssistant",
	screens: [
		{ path: "/", title: "First channel", description: "Where people land: the first channel." },
		{ path: "/channels/:channel", title: "Channel", description: "Messages with reactions; mention the agent and its reply streams in, with approvals in line." },
		{ path: "/channels/:channel/threads/:thread", title: "Thread", description: "A thread beside its channel, or as a sheet on a phone." },
		{ path: "/settings", title: "Agent settings", description: "The agent’s name, instructions and permissions." },
	],
	backend: { file: "services/Team.ts", service: "Team", sample: "services/seed.ts" },
	remove: ["services/seed.ts, and Team.sample in services/Team.ts"],
} as const satisfies TemplateManifest
