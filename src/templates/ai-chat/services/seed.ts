import type { ChatModel, ChatProject } from "../../../domain/Chat.ts"
import type { PromptSuggestion } from "../../../chat/PromptSuggestions.ts"
import type { ChatNode, ChatSettings, Conversation, ReplyChunk } from "../domain/Chat.ts"
import { type Answer, answerTo } from "./answers.ts"

// Sample data for the chat app: the models, the person's projects and past chats, and the answers
// the sample assistant writes. Times are hours before the service starts, so the sidebar's groups
// (Today, Yesterday, Previous 7 days…) always read right. Delete this file once your backend answers.

export const models: ReadonlyArray<ChatModel> = [
	{ id: "quill-4", name: "Quill 4", group: "Quill", description: "Careful answers, code and documents", capabilities: ["vision", "reasoning", "tools"], context: 200_000, price: { input: 3, output: 15 } },
	{ id: "quill-4-mini", name: "Quill 4 Mini", group: "Quill", description: "Quick everyday questions", capabilities: ["fast", "vision", "tools"], context: 128_000, price: { input: 0.25, output: 1.25 } },
	{ id: "quill-4-deep", name: "Quill 4 Deep", group: "Quill", description: "Hard problems: proofs, plans, debugging", capabilities: ["reasoning", "tools"], context: 200_000, price: { input: 15, output: 75 } },
	{ id: "ember-pro", name: "Ember Pro", group: "Ember", description: "Long documents and whole codebases", capabilities: ["vision", "files"], context: 1_000_000, price: { input: 2.5, output: 10 } },
	{ id: "ember-flash", name: "Ember Flash", group: "Ember", description: "Fast and cheap at any length", capabilities: ["fast", "files"], context: 1_000_000, price: { input: 0.1, output: 0.4 } },
	{ id: "fjord-70b", name: "Fjord 70B", group: "Open models", description: "Runs on your own servers", capabilities: ["fast"], context: 32_000, price: { input: 0.6, output: 0.6 } },
	{ id: "atlas-vision", name: "Atlas Vision", group: "Open models", capabilities: ["vision", "reasoning"], context: 64_000, price: { input: 1, output: 4 }, unavailable: "On the Pro plan" },
]

export const defaultSettings: ChatSettings = {
	theme: "system",
	defaultModel: "quill-4",
	instructions: "I'm a product engineer at a fintech startup. Prefer TypeScript, keep answers short, and show code before explaining it.",
	memory: true,
}

export const projects: ReadonlyArray<ChatProject> = [
	{ id: "launch", name: "Q1 launch" },
	{ id: "thesis", name: "Thesis: urban heat islands" },
]

export const suggestions: ReadonlyArray<PromptSuggestion> = [
	{ id: "retry", title: "Write a retry helper", detail: "with exponential backoff in TypeScript" },
	{ id: "compare", title: "Compare Postgres and SQLite", detail: "for a small team's internal tool" },
	{ id: "plan", title: "Plan a product launch", detail: "for a mobile app in six weeks" },
	{ id: "explain", title: "Explain a concept", detail: "like CRDTs, to a new engineer" },
]

export const me = { id: "maya", name: "Maya Chen", kind: "person" as const }
export const assistant = { id: "assistant", name: "Assistant", kind: "agent" as const }

/** The pieces of an answer in the order they stream: thoughts, a tool call, then the text. */
export const chunksFor = (
	answer: Answer,
	model: ChatModel | undefined,
	prompt: string,
): ReadonlyArray<ReplyChunk> => {
	const chunks: Array<ReplyChunk> = []
	if (model?.capabilities.includes("reasoning") === true) {
		for (const piece of answer.reasoning.match(/\S+\s*/gu) ?? []) chunks.push({ _tag: "Thinking", text: piece })
		chunks.push({ _tag: "Thought", seconds: Math.max(2, Math.round(answer.reasoning.length / 18)) })
	}
	if (model?.capabilities.includes("tools") === true && /latest|today|current|news|price|search/iu.test(prompt)) {
		chunks.push({ _tag: "Step", step: { id: "search", title: "Searched the web", status: "running", input: JSON.stringify({ query: prompt.slice(0, 80) }, null, 2) } })
		chunks.push({ _tag: "Step", step: { id: "search", title: "Searched the web", status: "succeeded", duration: "1.4s", input: JSON.stringify({ query: prompt.slice(0, 80) }, null, 2), result: JSON.stringify({ results: 8, top: "docs.example.dev" }, null, 2) } })
	}
	// a few words at a time, as tokens arrive; long answers in bigger pieces
	const size = answer.text.length > 6_000 ? 48 : 14
	for (let i = 0; i < answer.text.length; i += size) chunks.push({ _tag: "Text", text: answer.text.slice(i, i + size) })
	return chunks
}

// --- past chats ------------------------------------------------------------------------------------

interface SeedChat {
	readonly id: string
	readonly title: string
	readonly hoursAgo: number
	readonly pinned?: boolean
	readonly project?: string
	readonly model?: string
	/** what the person asked; the title when left out */
	readonly prompts?: ReadonlyArray<string>
}

const seedChats: ReadonlyArray<SeedChat> = [
	{
		id: "webhook-retries",
		title: "Retry logic for webhook deliveries",
		hoursAgo: 0.4,
		prompts: ["Write a retry helper for our webhook sender in TypeScript. It should back off and not hammer the receiver."],
	},
	{ id: "postgres-sqlite", title: "Postgres or SQLite for the admin tool", hoursAgo: 3, prompts: ["Compare Postgres and SQLite for our internal admin tool. Five engineers, one service."] },
	{ id: "standup", title: "Rewrite standup notes for the exec update", hoursAgo: 6 },
	{ id: "launch-plan", title: "Six-week launch plan", hoursAgo: 26, project: "launch", prompts: ["Plan a launch for our mobile app in six weeks."] },
	{ id: "crdts", title: "Explain CRDTs to a new engineer", hoursAgo: 30, pinned: true, prompts: ["Explain CRDTs like I'm a new engineer on the team."] },
	{ id: "pricing-page", title: "Pricing page copy, three tiers", hoursAgo: 52, project: "launch" },
	{ id: "heat-sources", title: "Sources on surface temperature in Phoenix", hoursAgo: 74, project: "thesis" },
	{ id: "sql-window", title: "SQL window function for running totals", hoursAgo: 99 },
	{ id: "flight", title: "Lisbon trip: three days, no car", hoursAgo: 130 },
	{ id: "regex", title: "Regex for Brazilian CPF numbers", hoursAgo: 190 },
	{ id: "interview", title: "Interview questions for a staff designer", hoursAgo: 260 },
	{ id: "lit-review", title: "Structure for the literature review chapter", hoursAgo: 330, project: "thesis", model: "quill-4-deep" },
	{ id: "budget", title: "Team offsite budget in a table", hoursAgo: 480 },
	{ id: "k8s", title: "Why is my pod stuck in CrashLoopBackOff?", hoursAgo: 640 },
	{ id: "naming", title: "Names for an internal deploy bot", hoursAgo: 900 },
	{ id: "contract", title: "Plain-language summary of the vendor contract", hoursAgo: 1_600 },
	{ id: "tax", title: "Quarterly estimated taxes, sole proprietor", hoursAgo: 3_100 },
	{ id: "onboarding", title: "Onboarding checklist for new hires", hoursAgo: 8_200 },
	{ id: "kanji", title: "日本語のメールを丁寧に書き直す", hoursAgo: 9_400 },
]

/** The sample chats, timed against `now` (milliseconds). */
export const seedConversations = (now: number): ReadonlyArray<Conversation> =>
	seedChats.map((chat) => {
		const at = (hours: number) => new Date(now - hours * 3_600_000).toISOString()
		const model = chat.model ?? "quill-4"
		const nodes: Array<ChatNode> = []
		const prompts = chat.prompts ?? [chat.title]
		let parent: string | null = null
		prompts.forEach((prompt, t) => {
			const user: ChatNode = { id: `${chat.id}-u${t}`, parent, role: "user", body: prompt, at: at(chat.hoursAgo + 0.05) }
			nodes.push(user)
			// the first chat was answered twice: the person asked for another version
			const versions = chat.id === "webhook-retries" ? 2 : 1
			for (let v = 0; v < versions; v++) {
				const answer = answerTo(prompt, false, v)
				nodes.push({
					id: `${chat.id}-a${t}-${v}`,
					parent: user.id,
					role: "assistant",
					body: answer.text,
					at: at(chat.hoursAgo - v * 0.01),
					model,
					reasoning: { text: answer.reasoning, seconds: 4 + v * 3 },
				})
			}
			parent = nodes.at(-1)!.id
		})
		return {
			id: chat.id,
			title: chat.title,
			updatedAt: at(chat.hoursAgo),
			...(chat.pinned === true ? { pinned: true } : {}),
			...(chat.project === undefined ? {} : { project: chat.project }),
			model,
			nodes,
			selected: {},
			link: null,
		}
	})

/** What the sample transcriber hears: the words of a request, more of them the longer someone talks. */
export const spokenWords = "Can you summarize the three biggest risks in the launch plan and suggest one mitigation for each"

export const transcriptAt = (seconds: number) => {
	const words = spokenWords.split(" ")
	return words.slice(0, Math.min(words.length, Math.max(1, Math.round(seconds * 2.6)))).join(" ")
}

/** Many chats at once, for the worst case: two hundred, across two years. */
export const manyConversations = (now: number): ReadonlyArray<Conversation> =>
	Array.from({ length: 200 }, (_, i) => ({
		id: `bulk-${i}`,
		title: i % 17 === 0
			? "A very long conversation title that someone typed as their whole first message without stopping to think about the sidebar"
			: `${["Draft", "Review", "Question about", "Notes on", "Fix for"][i % 5]} ${["the billing export", "Q3 roadmap", "flaky test in CI", "onboarding email", "rate limits"][i % 5]} #${i + 1}`,
		updatedAt: new Date(now - i * 3.7 * 3_600_000).toISOString(),
		model: "quill-4",
		nodes: [],
		selected: {},
		link: null,
	}))
