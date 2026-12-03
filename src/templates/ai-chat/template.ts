import type { TemplateManifest } from "../../../scripts/starters.ts"

export const template = {
	slug: "ai-chat",
	order: 10,
	title: "AI chat",
	description: "An assistant people talk to all day: chats in a searchable sidebar, answers that stream, other versions to compare, files, voice, and a link to share.",
	dir: "ai-chat",
	entry: "AiChat",
	screens: [
		{ path: "/", title: "New chat", description: "A greeting, prompts to start from, the model picker and the composer." },
		{ path: "/c/:id", title: "Chat", description: "The conversation: streamed answers with Stop, Retry with any model, versions, edits that branch, ratings, read aloud and share." },
	],
	backend: { file: "services/Chats.ts", service: "Chats", sample: "services/seed.ts" },
	remove: ["services/seed.ts, and Chats.sample in services/Chats.ts, which writes the sample answers", "The voice button, if you have no speech-to-text: VoiceInput in pages/chats/ChatPage.ts"],
} as const satisfies TemplateManifest
