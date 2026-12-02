import { Effect, Layer, Ref, Stream } from "effect"
import { describe, expect, it } from "vitest"
import { percentText } from "../src/chat/ContextMeter.ts"
import { dateGroupOf, groupByDate, matchesQuery } from "../src/chat/ConversationList.ts"
import { groupModels } from "../src/chat/ModelPicker.ts"
import { promptOf } from "../src/chat/PromptSuggestions.ts"
import { speakable } from "../src/chat/ReadAloud.ts"
import { contextShare, costTier, estimateTokens, formatTokens, priceText } from "../src/domain/Chat.ts"
import { pathOf, siblingOf, titleFrom, type ChatNode } from "../src/templates/ai-chat/domain/Chat.ts"
import { Chats } from "../src/templates/ai-chat/services/Chats.ts"
import { chunksFor, models, topicOf } from "../src/templates/ai-chat/services/seed.ts"
import { SampleLatency } from "../src/templates/shared/sample.ts"

// The AI chat pieces' rules: token and price words, the sidebar's date groups and search, the
// versions of a conversation, and the sample service's answers, stops and deletes.

describe("chat domain words", () => {
	it("reads token counts and prices as people do", () => {
		expect([formatTokens(900), formatTokens(2_400), formatTokens(128_000), formatTokens(1_000_000), formatTokens(-1)]).toEqual(["900", "2.4K", "128K", "1M", "—"])
		expect(costTier({ price: { input: 0.1, output: 0.4 } })).toBe(1)
		expect(costTier({ price: { input: 3, output: 15 } })).toBe(2)
		expect(costTier({ price: { input: 15, output: 75 } })).toBe(3)
		expect(costTier({})).toBeUndefined()
		expect(priceText({ price: { input: 0.25, output: 1.25 } })).toBe("$0.25 in, $1.25 out per million tokens")
		expect(estimateTokens("abcdefgh")).toBe(2)
	})

	it("never says 0% for a started chat, nor 100% before it's full", () => {
		expect(percentText(0)).toBe("0%")
		expect(percentText(0.001)).toBe("1%")
		expect(percentText(0.996)).toBe("99%")
		expect(percentText(1)).toBe("100%")
		expect(contextShare({ limit: 100, system: 60, files: 60, conversation: 0 })).toBe(1)
	})

	it("groups models by family in the order they come", () => {
		expect(groupModels(models).map((g) => g.group)).toEqual(["Quill", "Ember", "Open models"])
	})

	it("sends a suggestion's own prompt, or its title and detail", () => {
		expect(promptOf({ id: "a", title: "Plan a launch", detail: "in six weeks" })).toBe("Plan a launch in six weeks")
		expect(promptOf({ id: "b", title: "Hi", prompt: "Say hello" })).toBe("Say hello")
	})

	it("reads replies aloud without their code or markup", () => {
		expect(speakable("Use **this**:\n\n```ts\nconst a = 1\n```\n\nThen [see docs](https://x.dev).")).toBe("Use this : Code omitted. Then see docs.")
	})
})

describe("conversation list", () => {
	const now = "2026-11-30T16:00:00.000Z"
	it("puts chats under Today, Yesterday, the previous 7 and 30 days, months and years", () => {
		const at = (hours: number) => new Date(Date.parse(now) - hours * 3_600_000).toISOString()
		expect(dateGroupOf(at(1), now, "UTC")).toBe("Today")
		expect(dateGroupOf(at(20), now, "UTC")).toBe("Yesterday")
		expect(dateGroupOf(at(24 * 4), now, "UTC")).toBe("Previous 7 days")
		expect(dateGroupOf(at(24 * 20), now, "UTC")).toBe("Previous 30 days")
		expect(dateGroupOf("2026-08-03T10:00:00Z", now, "UTC")).toBe("August")
		expect(dateGroupOf("2025-08-03T10:00:00Z", now, "UTC")).toBe("2025")
		expect(dateGroupOf("not a date", now, "UTC")).toBe("Older")
	})

	it("follows the reader's calendar day, not UTC's", () => {
		// 03:00 UTC is still the evening before in Los Angeles
		expect(dateGroupOf("2026-11-30T03:00:00Z", "2026-11-30T16:00:00Z", "America/Los_Angeles")).toBe("Yesterday")
		expect(dateGroupOf("2026-11-30T03:00:00Z", "2026-11-30T16:00:00Z", "UTC")).toBe("Today")
	})

	it("groups newest first and keeps each heading once", () => {
		const groups = groupByDate([
			{ updatedAt: "2026-11-20T10:00:00Z" }, { updatedAt: "2026-11-30T15:00:00Z" }, { updatedAt: "2026-11-30T09:00:00Z" },
		], now, "UTC")
		expect(groups.map((g) => [g.label, g.items.length])).toEqual([["Today", 2], ["Previous 30 days", 1]])
	})

	it("matches every word of a search, in any order and case", () => {
		expect(matchesQuery("Postgres or SQLite for the admin tool", "sqlite ADMIN")).toBe(true)
		expect(matchesQuery("Postgres or SQLite", "mysql")).toBe(false)
		expect(matchesQuery("日本語のメール", "メール")).toBe(true)
	})
})

describe("conversation versions", () => {
	const node = (id: string, parent: string | null, role: "user" | "assistant" = "user"): ChatNode => ({ id, parent, role, body: id, at: "" })
	const nodes = [node("q1", null), node("a1", "q1", "assistant"), node("a1b", "q1", "assistant"), node("q2", "a1b"), node("q1b", null), node("a2", "q1b", "assistant")]

	it("shows the newest version under each parent by default", () => {
		expect(pathOf(nodes, {}).map((p) => `${p.node.id} ${p.index}/${p.count}`)).toEqual(["q1b 2/2", "a2 1/1"])
	})

	it("follows the selected versions, and a pick over what's stored", () => {
		expect(pathOf(nodes, { root: "q1" }).map((p) => p.node.id)).toEqual(["q1", "a1b", "q2"])
		expect(pathOf(nodes, { root: "q1" }, { q1: "a1" }).map((p) => p.node.id)).toEqual(["q1", "a1"])
	})

	it("steps between siblings, and not past the ends", () => {
		expect(siblingOf(nodes, "a1b", -1)?.id).toBe("a1")
		expect(siblingOf(nodes, "a1b", 1)).toBeUndefined()
		expect(siblingOf(nodes, "q1", 1)?.id).toBe("q1b")
	})

	it("titles a chat from its first words, cut at a word", () => {
		expect(titleFrom("## Plan a launch")).toBe("Plan a launch")
		expect(titleFrom("")).toBe("Untitled chat")
		expect(titleFrom("Write a retry helper for our webhook sender in TypeScript please")).toBe("Write a retry helper for our webhook sender in…")
	})
})

describe("sample Chats service", () => {
	const run = <A, E>(effect: Effect.Effect<A, E, Chats>) =>
		Effect.runPromise(effect.pipe(Effect.provide(Chats.sample), Effect.provide(Layer.succeed(SampleLatency, 0))))

	it("answers by topic, with reasoning only from a reasoning model", () => {
		expect(topicOf("compare postgres vs sqlite", false)).toBe("compare")
		expect(topicOf("anything", true)).toBe("image")
		const quick = chunksFor({ text: "Hi", reasoning: "think", topic: "general" }, models.find((m) => m.id === "quill-4-mini"), "x")
		expect(quick.some((c) => c._tag === "Thinking")).toBe(false)
		const careful = chunksFor({ text: "Hi", reasoning: "think", topic: "general" }, models.find((m) => m.id === "quill-4"), "x")
		expect(careful[0]?._tag).toBe("Thinking")
	})

	it("starts a chat with its first message and stores the answer as the selected version", () =>
		run(Effect.gen(function* () {
			const chats = yield* Chats
			yield* Stream.runDrain(chats.ask({ conversation: "new-1", model: "quill-4", user: { id: "u1", parent: null, body: "Compare Postgres and SQLite" }, reply: { id: "r1", parent: "u1" } }))
			const chat = yield* chats.conversation("new-1")
			expect(chat.title).toBe("Compare Postgres and SQLite")
			expect(pathOf(chat.nodes, chat.selected).map((p) => p.node.id)).toEqual(["u1", "r1"])
			expect(chat.nodes.find((n) => n.id === "r1")?.body).toContain("| Setup |")
			yield* Stream.runDrain(chats.ask({ conversation: "new-1", model: "ember-pro", reply: { id: "r2", parent: "u1" } }))
			const again = yield* chats.conversation("new-1")
			expect(pathOf(again.nodes, again.selected).map((p) => `${p.node.id} ${p.index}/${p.count}`)).toEqual(["u1 1/1", "r2 2/2"])
			// trying again with another model leaves the chat's own model alone
			expect(again.model).toBe("quill-4")
		})))

	it("keeps what a stopped answer wrote, marked stopped", () =>
		run(Effect.gen(function* () {
			const chats = yield* Chats
			const taken = yield* Ref.make(0)
			yield* chats.ask({ conversation: "new-2", model: "quill-4-mini", user: { id: "u1", parent: null, body: "Write the full guide" }, reply: { id: "r1", parent: "u1" } }).pipe(
				Stream.filter((c) => c._tag === "Text"),
				Stream.take(3),
				Stream.tap(() => Ref.update(taken, (n) => n + 1)),
				Stream.runDrain,
			)
			const chat = yield* chats.conversation("new-2")
			const answer = chat.nodes.find((n) => n.id === "r1")
			expect(answer?.end?.status).toBe("stopped")
			expect(answer?.body.length).toBeGreaterThan(0)
			expect(answer?.body.length).toBeLessThan(200)
		})))

	it("deletes a chat and brings it back", () =>
		run(Effect.gen(function* () {
			const chats = yield* Chats
			yield* chats.remove("crdts")
			expect((yield* chats.list).conversations.some((c) => c.id === "crdts")).toBe(false)
			yield* chats.restore("crdts")
			expect((yield* chats.list).conversations.find((c) => c.id === "crdts")?.pinned).toBe(true)
		})))

	it("shares a snapshot, counts it, and stops sharing", () =>
		run(Effect.gen(function* () {
			const chats = yield* Chats
			const link = yield* chats.share("webhook-retries", false)
			expect(link.messages).toBe(2)
			expect((yield* chats.list).conversations.find((c) => c.id === "webhook-retries")?.shared).toBe(true)
			yield* chats.unshare("webhook-retries")
			expect((yield* chats.conversation("webhook-retries")).link).toBeNull()
		})))
})
