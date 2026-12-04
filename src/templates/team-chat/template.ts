import type { TemplateManifest } from "../../../scripts/starters.ts"

export const template = {
	slug: "team-chat",
	order: 120,
	title: "Team chat",
	description: "Channels, DMs, threads, huddles and agents for a company that talks all day: canvases and lists beside the talk, messages sent later, and summaries when you fall behind.",
	dir: "team-chat",
	entry: "TeamChat",
	screens: [
		{ path: "/", title: "Home", description: "The conversation list on a phone; the last conversation on a wide screen." },
		{ path: "/c/:id", title: "Conversation", description: "A channel or DM: opens at the New line, with Messages, Canvas, List, Files and Pins tabs, send later, and a live huddle banner." },
		{ path: "/c/:id/t/:thread", title: "Thread", description: "A thread beside its conversation, or its own screen on a phone." },
		{ path: "/activity", title: "Activity", description: "Mentions, thread replies and reactions, with filters and mark read." },
		{ path: "/unreads", title: "Unreads", description: "Everything new, by conversation, with Catch up and mark read." },
		{ path: "/saved", title: "Saved", description: "Messages saved for later, with reminders." },
		{ path: "/scheduled", title: "Scheduled", description: "Messages waiting to send: edit, send now or cancel." },
		{ path: "/search", title: "Search", description: "Messages, files, channels and people, narrowed with from:, in: and has:." },
		{ path: "/dms", title: "DMs", description: "Direct and group messages." },
		{ path: "/you", title: "You", description: "Your status, availability and paused notifications." },
	],
	backend: { file: "services/Chat.ts", service: "Chat", sample: "services/seed.ts" },
	remove: ["services/seed.ts, and Chat.sample in services/Chat.ts", "replyFor in services/seed.ts and the AwaitAnswer command, which stand in for real people"],
} as const satisfies TemplateManifest
