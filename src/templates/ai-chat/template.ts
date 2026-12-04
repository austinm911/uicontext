import type { TemplateManifest } from "../../../scripts/starters.ts"

export const template = {
	slug: "ai-chat",
	order: 10,
	title: "Chat",
	description: "An assistant people talk to all day: answers that stream, cite their sources and open what they make beside the chat, projects with their own files, and a link to share.",
	dir: "ai-chat",
	entry: "AiChat",
	screens: [
		{ path: "/", title: "New chat", description: "A greeting, prompts that each run a demo, and the composer with research, effort and the model." },
		{ path: "/c/:id", title: "Chat", description: "The conversation: streamed answers, tool calls, sources, artifacts beside the chat with Preview, Code and versions, Retry with any model, edits that branch, and share." },
		{ path: "/p/:id", title: "Project", description: "A project's home: a new chat in it, its chats, and the files and instructions the assistant reads." },
	],
	backend: { file: "services/Chats.ts", service: "Chats", sample: "services/seed.ts" },
	remove: ["services/seed.ts, services/answers.ts, services/artifacts.ts and services/research.ts, and Chats.sample in services/Chats.ts, which writes the sample answers", "The voice button, if you have no speech-to-text: VoiceInput in pages/chats/ChatPage.ts"],
	preview: { fixtures: ["worst", "empty"] },
} as const satisfies TemplateManifest
