import type { ChatModel, ChatProject } from "../../../domain/Chat.ts"
import type { PromptSuggestion } from "../../../chat/PromptSuggestions.ts"
import type { ChatNode, ChatSettings, Conversation, ReplyChunk } from "../domain/Chat.ts"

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

// --- answers ---------------------------------------------------------------------------------------

const retryCode = `\`\`\`ts
export const withRetry = async <A>(
  run: () => Promise<A>,
  { attempts = 5, base = 250, cap = 8_000 } = {},
): Promise<A> => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await run()
    } catch (error) {
      if (attempt >= attempts || !isRetryable(error)) throw error
      // full jitter: a random wait up to the backoff, so clients don't retry in lockstep
      const backoff = Math.min(cap, base * 2 ** (attempt - 1))
      await sleep(Math.random() * backoff)
    }
  }
}

const isRetryable = (error: unknown) =>
  error instanceof HttpError ? error.status === 429 || error.status >= 500 : true
\`\`\``

const compareTable = `| | Postgres | SQLite |
|---|---|---|
| Setup | A server to run and back up | One file next to the app |
| Concurrent writers | Many | One at a time |
| Size it handles well | Terabytes | Tens of gigabytes |
| Full-text search | Built in, with ranking | FTS5 extension |
| Hosting cost | $15–50 a month managed | Free |`

const answers: Record<string, ReadonlyArray<string>> = {
	code: [
		`Here's a small helper with exponential backoff and jitter:\n\n${retryCode}\n\nTwo details matter in production:\n\n1. **Only retry what can succeed later.** A 400 will fail every time; a 429 or a 503 may not.\n2. **Cap the total wait.** Five attempts with an 8-second cap keeps the worst case under 20 seconds.\n\nWant a version that reads the \`Retry-After\` header too?`,
		`A compact version, if you'd rather not hand-roll the loop:\n\n\`\`\`ts\nconst delays = [250, 500, 1_000, 2_000, 4_000]\n\nexport async function withRetry<A>(run: () => Promise<A>): Promise<A> {\n  let last: unknown\n  for (const delay of [0, ...delays]) {\n    if (delay > 0) await sleep(delay * (0.5 + Math.random()))\n    try { return await run() } catch (error) { last = error }\n  }\n  throw last\n}\n\`\`\`\n\nIt trades configurability for being easy to read in review. The fixed list also makes the worst case obvious: about 7.5 seconds.`,
	],
	compare: [
		`For a small team's internal tool, **SQLite is usually enough**, and Postgres earns its keep once several services write at once.\n\n${compareTable}\n\nPick SQLite if one app owns the data and you deploy to a single machine. Pick Postgres if you expect background workers, analytics queries, or more than one writer.`,
		`Short version: start with SQLite, plan the exit.\n\n${compareTable}\n\nKeep the queries portable (no SQLite-only date functions) and moving later is an afternoon, not a project.`,
	],
	plan: [
		`Here's a six-week plan that leaves room for one slip:\n\n**Weeks 1–2: Foundations**\n- Lock the scope: three must-have flows, everything else waits\n- Set up the beta group (40–60 people) and the feedback channel\n\n**Weeks 3–4: Beta**\n- Ship to beta on day 15; fix crashes within 24 hours\n- Draft store listing, screenshots and the launch post\n\n**Week 5: Freeze**\n- Feature freeze on Monday; only fixes merge\n- Submit to both stores by Wednesday, since review can take 2–3 days\n\n**Week 6: Launch**\n- Launch on a Tuesday, not a Friday\n- Watch crash-free sessions; roll back above 1% crashes\n\n| Risk | Likelihood | Plan |\n|---|---|---|\n| Store review rejects the build | Medium | Submit a week early |\n| Beta finds a data-loss bug | Low | Freeze two days earlier |\n| Press embargo leaks | Low | Have the post ready to publish |`,
	],
	explain: [
		`A **CRDT** (conflict-free replicated data type) is a data structure that several people can edit at once, offline, and that always merges to the same result without a server deciding who wins.\n\nThe trick is to design edits so that order doesn't matter:\n\n- A **counter** keeps one number per person and sums them. Two people adding 1 at once gives 2, never 1.\n- A **set** remembers what was added and removed, with unique tags, so "add then remove" and "remove then add" agree.\n- **Text** gives every character an id between its neighbours, so two insertions at the same spot both survive in a stable order.\n\nThe cost is memory: a CRDT remembers more than the visible value. Libraries compress that history, which is why they feel instant even on long documents.`,
	],
	general: [
		`Good question. Here's how I'd think about it:\n\n1. **Start from the outcome.** Write down what "done" looks like in one sentence.\n2. **Find the constraint.** Usually it's time, money or one person's attention, rarely all three.\n3. **Make the smallest next step concrete.** Something you can finish today.\n\nIf you share a bit more about the situation, I can make this specific.`,
		`Here's a different angle: work backwards from the decision you need to make, list what would change your mind, and go find just that. Most of the rest is noise.\n\nTell me the decision and I'll help you list those points.`,
	],
	image: [
		`The screenshot shows the **checkout error** "Card declined: do_not_honor" on the payment step.\n\nThat code comes from the card's bank, not from your app, so retrying won't help. What you can do:\n\n- Show a clearer message: *"Your bank declined this card. Try another card or contact your bank."*\n- Log the decline code so support can tell it apart from a fraud block\n- Offer a second payment method right on that screen`,
	],
}

const reasoningFor: Record<string, string> = {
	code: "They want a retry helper. Exponential backoff alone causes synchronized retries; add full jitter. Only retry 429 and 5xx. Keep it generic over the promise type, and note the total wait.",
	compare: "Internal tool, small team: the deciding factors are concurrent writers and ops burden. A table works well here. End with a clear rule for choosing.",
	plan: "Six weeks, mobile app. Store review time is the usual surprise, so freeze in week five. Include risks with likelihood.",
	explain: "Explain CRDTs without math: the key idea is commutative merges. Use counter, set and text as escalating examples, then the trade-off.",
	general: "The question is open-ended. Offer a short framework and ask for specifics instead of guessing.",
	image: "The image is a checkout screen with a decline code do_not_honor. That's issuer-side. Suggest messaging and logging.",
}

/** What kind of answer a prompt gets. */
export const topicOf = (prompt: string, hasImage: boolean): string => {
	const text = prompt.toLowerCase()
	if (hasImage) return "image"
	if (/500[- ]line|five hundred lines/u.test(text)) return "huge-code"
	if (/full guide|20k|long answer|in depth|everything about/u.test(text)) return "long"
	if (/retry|code|function|typescript|bug|regex|sql query|script/u.test(text)) return "code"
	if (/compare|versus| vs\.? |postgres|sqlite|which is better/u.test(text)) return "compare"
	if (/plan|launch|roadmap|schedule/u.test(text)) return "plan"
	if (/explain|what is|how does|crdt/u.test(text)) return "explain"
	return "general"
}

/** A 20,000-character answer: a guide long enough to scroll for a while. */
const longGuide = () => {
	const sections = ["Why teams adopt it", "Before you start", "Setting up the project", "Modelling the data", "Handling errors", "Testing", "Deploying", "Watching it in production", "Common mistakes", "Where to go next"]
	const paragraph = (n: number) =>
		`Step ${n} is where most teams either save a week or lose one. Write down what you expect to happen, run it against real data, and compare the two before moving on. When they disagree, the disagreement is the finding: it tells you which assumption was wrong, and it's cheaper to learn that now than after the first customer does. Keep the notes next to the code, so the next person reads why it's shaped this way instead of guessing.`
	let text = "# The complete guide\n\nThis guide walks through the whole path, from an empty folder to a service you can leave running over a holiday weekend.\n\n"
	for (const [i, section] of sections.entries()) {
		text += `## ${i + 1}. ${section}\n\n`
		for (let p = 0; p < 4; p++) text += `${paragraph(i * 4 + p + 1)}\n\n`
		if (i === 3) text += `${compareTable}\n\n`
		if (i === 4) text += `${retryCode}\n\n`
	}
	return text.trimEnd()
}

/** A 500-line code block: a generated lookup table, as a model writes when asked for one. */
const hugeCode = () => {
	const lines = ["```ts", "// Country calling codes, generated from the 2026 numbering plan", "export const callingCodes: ReadonlyArray<readonly [string, string]> = ["]
	for (let i = 0; i < 494; i++) lines.push(`  ["region-${String(i + 1).padStart(3, "0")}", "+${(i * 7) % 999 + 1}"], // ${["Pacific", "Atlantic", "Indian", "Arctic"][i % 4]} zone, group ${Math.floor(i / 25) + 1}`)
	lines.push("]", "```")
	return `Here's the full table, 500 lines:\n\n${lines.join("\n")}\n\nIt's sorted by region id; sort by code with \`callingCodes.toSorted(([, a], [, b]) => a.localeCompare(b))\`.`
}

/** The answer to a prompt: the `variant`-th version, for Retry. */
export const answerFor = (prompt: string, hasImage: boolean, variant: number): { readonly text: string; readonly reasoning: string; readonly topic: string } => {
	const topic = topicOf(prompt, hasImage)
	if (topic === "long") return { topic, text: longGuide(), reasoning: "They asked for everything. Structure it in numbered sections so it scans." }
	if (topic === "huge-code") return { topic, text: hugeCode(), reasoning: "A long generated table; keep it in one block." }
	const list = answers[topic] ?? answers.general!
	return { topic, text: list[variant % list.length]!, reasoning: reasoningOf(topic) }
}
const reasoningOf = (topic: string) => reasoningFor[topic] ?? reasoningFor.general!

/** The pieces of an answer in the order they stream: thoughts, a tool call, then the text. */
export const chunksFor = (
	answer: { readonly text: string; readonly reasoning: string; readonly topic: string },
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
	readonly turns?: ReadonlyArray<readonly [string, string]>
}

const seedChats: ReadonlyArray<SeedChat> = [
	{
		id: "webhook-retries",
		title: "Retry logic for webhook deliveries",
		hoursAgo: 0.4,
		turns: [["Write a retry helper for our webhook sender in TypeScript. It should back off and not hammer the receiver.", "code"]],
	},
	{ id: "postgres-sqlite", title: "Postgres or SQLite for the admin tool", hoursAgo: 3, turns: [["Compare Postgres and SQLite for our internal admin tool. Five engineers, one service.", "compare"]] },
	{ id: "standup", title: "Rewrite standup notes for the exec update", hoursAgo: 6 },
	{ id: "launch-plan", title: "Six-week launch plan", hoursAgo: 26, project: "launch", turns: [["Plan a launch for our mobile app in six weeks.", "plan"]] },
	{ id: "crdts", title: "Explain CRDTs to a new engineer", hoursAgo: 30, pinned: true, turns: [["Explain CRDTs like I'm a new engineer on the team.", "explain"]] },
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
		const turns = chat.turns ?? [[`${chat.title}.`, "general"]]
		let parent: string | null = null
		turns.forEach(([prompt, topic], t) => {
			const user: ChatNode = { id: `${chat.id}-u${t}`, parent, role: "user", body: prompt, at: at(chat.hoursAgo + 0.05) }
			nodes.push(user)
			const list = answers[topic] ?? answers.general!
			const reasoning = reasoningFor[topic] ?? reasoningFor.general!
			// the first chat was answered twice: the person asked for another version
			const versions = chat.id === "webhook-retries" ? 2 : 1
			for (let v = 0; v < versions; v++) {
				nodes.push({
					id: `${chat.id}-a${t}-${v}`,
					parent: user.id,
					role: "assistant",
					body: list[v % list.length]!,
					at: at(chat.hoursAgo - v * 0.01),
					model,
					reasoning: { text: reasoning, seconds: 4 + v * 3 },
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
