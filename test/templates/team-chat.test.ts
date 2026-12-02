import { Effect, Layer } from "effect"
import { describe, expect, it } from "vitest"
import { parseSearchQuery } from "../../src/kit/Search.ts"
import { Chat, ChatFixture } from "../../src/templates/team-chat/services/Chat.ts"
import { SampleLatency } from "../../src/templates/shared/sample.ts"

// The team chat's sample service: unread counts that only direct attention earns, activity with real
// counts, threads sent to the channel too, mark unread, search scopes, and the worst-case fixture.

const at = "2026-12-02T12:00:00.000Z"
const run = <A, E>(effect: Effect.Effect<A, E, Chat>, fixture: "sample" | "worst" = "sample") =>
	Effect.runPromise(effect.pipe(Effect.provide(Chat.sample.pipe(Layer.provide(Layer.mergeAll(Layer.succeed(SampleLatency, 0), Layer.succeed(ChatFixture, fixture)))))))

describe("team chat: the sample workspace", () => {
	it("counts DMs and mentions, and keeps muted channels quiet", () =>
		run(Effect.gen(function* () {
			const chat = yield* Chat
			const workspace = yield* chat.workspace
			const rows = workspace.sections.flatMap((s) => s.rows)
			const row = (id: string) => rows.find((r) => r.id === id)!
			expect(workspace.dms).toBe(3)
			expect(row("design-crit")).toMatchObject({ unread: true, mentions: 1 })
			expect(row("eng-platform").mentions).toBeUndefined()
			expect(row("random")).toMatchObject({ muted: true, unread: true })
			expect(row("dm-mira").unread).toBeUndefined()
		})))

	it("lists 3 mentions, 2 threads and 5 reactions as activity", () =>
		run(Effect.gen(function* () {
			const chat = yield* Chat
			const { items } = yield* chat.activity
			const count = (kind: string) => items.filter((i) => i.kind === kind).length
			expect([count("mention"), count("thread"), count("reaction")]).toEqual([3, 2, 5])
			yield* chat.markActivityRead(items.filter((i) => i.kind === "thread").map((i) => i.id))
			expect((yield* chat.activity).items.filter((i) => i.kind === "thread" && i.unread)).toHaveLength(0)
		})))

	it("sends a thread reply to the channel too, and marks it read", () =>
		run(Effect.gen(function* () {
			const chat = yield* Chat
			yield* chat.post({ conversation: "eng-platform", parent: "eng-platform-2", broadcast: true, id: "x1", body: "On it", at })
			const detail = yield* chat.conversation("eng-platform", 60)
			expect(detail.messages.at(-1)).toMatchObject({ id: "x1-c", body: "On it", fromThread: { parent: "eng-platform-2" } })
			expect(detail.messages.find((m) => m.id === "eng-platform-2")?.replies?.count).toBe(7)
			expect(detail.lastRead).toBe("x1-c")
		})))

	it("marks a message unread, and deletes a message that started a thread into a placeholder", () =>
		run(Effect.gen(function* () {
			const chat = yield* Chat
			yield* chat.markUnread({ conversation: "general", message: "general-2" })
			expect((yield* chat.conversation("general", 60)).lastRead).toBe("general-1")
			yield* chat.remove("eng-platform-2")
			const kept = (yield* chat.conversation("eng-platform", 60)).messages.find((m) => m.id === "eng-platform-2")
			expect(kept).toMatchObject({ deleted: true, body: "" })
		})))

	it("refuses a post where only admins write", () =>
		run(Effect.gen(function* () {
			const chat = yield* Chat
			const refused = yield* Effect.flip(chat.post({ conversation: "announcements", id: "x2", body: "hi", at }))
			expect(refused.reason).toBe("Only admins can post here.")
		})))

	it("searches with scopes", () =>
		run(Effect.gen(function* () {
			const chat = yield* Chat
			expect(parseSearchQuery("launch from:@maya has:file")).toEqual({ text: "launch", scopes: { "from:": ["@maya"], "has:": ["file"] } })
			const byMira = yield* chat.search("pricing from:@mira")
			expect(byMira.results.every((r) => r.source !== "Messages" || r.title.startsWith("Mira Patel"))).toBe(true)
			const files = yield* chat.search("has:file in:#design-crit")
			expect(files.results.filter((r) => r.source === "Files").map((r) => r.title)).toContain("pricing-v4-desktop.png")
		})))
})

describe("team chat: the worst case", () => {
	it("holds 1,000 messages, a crowd and long names, a page at a time", () =>
		run(Effect.gen(function* () {
			const chat = yield* Chat
			const workspace = yield* chat.workspace
			expect(workspace.conversations.find((c) => c.id === "general")?.memberCount).toBe(1284)
			const page = yield* chat.conversation("load-test", 60)
			expect(page.messages).toHaveLength(60)
			expect(page.more).toBe(true)
			expect((yield* chat.conversation("load-test", 1000)).more).toBe(false)
		}), "worst"))
})
