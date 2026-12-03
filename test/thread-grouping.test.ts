import { describe, expect, it } from "vitest"
import type { Actor } from "../src/domain/Actor.ts"
import { channelDays, dayLabel } from "../src/kit/Channel.ts"
import { toggleReaction } from "../src/kit/Reactions.ts"
import { thoughtFor } from "../src/kit/Stream.ts"
import { continuesGroup, groupMessages, type ConversationMessage } from "../src/kit/Conversation.ts"

// Grouping: consecutive messages from one actor within five minutes share a header.

const ada: Actor = { id: "ada", name: "Ada Lovelace", kind: "person" }
const ben: Actor = { id: "ben", name: "Ben Okafor", kind: "person" }
const scout: Actor = { id: "scout", name: "Scout", kind: "agent" }
const message = (id: string, actor: Actor, at: string, extra: Partial<ConversationMessage> = {}): ConversationMessage => ({ id, actor, at, body: id, ...extra })
const shape = (messages: ReadonlyArray<ConversationMessage>) => groupMessages(messages).map((g) => `${g.message.id}:${g.first ? "F" : "-"}${g.last ? "L" : "-"}`)

describe("groupMessages", () => {
	it("groups one actor's consecutive messages within five minutes", () => {
		expect(shape([
			message("a1", ada, "2026-12-01T09:00:00Z"),
			message("a2", ada, "2026-12-01T09:02:00Z"),
			message("a3", ada, "2026-12-01T09:05:00Z"),
			message("b1", ben, "2026-12-01T09:05:30Z"),
		])).toEqual(["a1:F-", "a2:--", "a3:-L", "b1:FL"])
	})

	it("starts a new group after a five-minute gap, measured from the message before", () => {
		expect(shape([
			message("a1", ada, "2026-12-01T09:00:00Z"),
			message("a2", ada, "2026-12-01T09:04:00Z"),
			message("a3", ada, "2026-12-01T09:08:00Z"),
			message("a4", ada, "2026-12-01T09:13:01Z"),
		])).toEqual(["a1:F-", "a2:--", "a3:-L", "a4:FL"])
	})

	it("breaks on another actor, even for a moment, and on whom an agent acts for", () => {
		expect(shape([
			message("a1", ada, "2026-12-01T09:00:00Z"),
			message("b1", ben, "2026-12-01T09:00:10Z"),
			message("a2", ada, "2026-12-01T09:00:20Z"),
			message("s1", scout, "2026-12-01T09:00:30Z", { onBehalfOf: ada }),
			message("s2", scout, "2026-12-01T09:00:40Z", { onBehalfOf: ben }),
			message("s3", scout, "2026-12-01T09:00:50Z", { onBehalfOf: ben }),
		])).toEqual(["a1:FL", "b1:FL", "a2:FL", "s1:FL", "s2:F-", "s3:-L"])
	})

	it("never groups across days, out of order times or unreadable times", () => {
		expect(continuesGroup(message("a", ada, "2026-12-01T23:59:00"), message("b", ada, "2026-12-02T00:01:00"))).toBe(false)
		expect(continuesGroup(message("a", ada, "2026-12-01T09:05:00Z"), message("b", ada, "2026-12-01T09:01:00Z"))).toBe(false)
		expect(continuesGroup(message("a", ada, "yesterday"), message("b", ada, "yesterday"))).toBe(false)
	})

	it("takes another window", () => {
		const pair = [message("a1", ada, "2026-12-01T09:00:00Z"), message("a2", ada, "2026-12-01T09:00:45Z")]
		expect(groupMessages(pair, 30_000).map((g) => g.first)).toEqual([true, true])
	})
})

describe("channel days", () => {
	it("splits messages into days, labelled from now, and groups each day", () => {
		const days = channelDays([
			message("old", ada, "2026-11-27T10:00:00Z"),
			message("y1", ben, "2026-11-30T10:00:00Z"),
			message("t1", ada, "2026-12-01T09:00:00Z"),
			message("t2", ada, "2026-12-01T09:01:00Z"),
		], "2026-12-01T12:00:00Z", { timeZone: "UTC", locale: "en-US" })
		expect(days.map((d) => d.label)).toEqual(["Friday, November 27", "Yesterday", "Today"])
		expect(days[2]!.messages.map((g) => g.first)).toEqual([true, false])
	})

	it("reads the day in the reader's time zone", () => {
		expect(dayLabel("2026-12-01T02:00:00Z", "2026-12-01T12:00:00Z", { timeZone: "America/Los_Angeles" })).toBe("Yesterday")
		expect(dayLabel("2026-12-01T02:00:00Z", "2026-12-01T12:00:00Z", { timeZone: "UTC" })).toBe("Today")
	})
})

describe("reactions and reasoning", () => {
	it("adds, counts and takes back the reader's reaction", () => {
		const start = [{ emoji: "👍", count: 2, mine: false, names: ["Ben", "Mira"] }]
		const added = toggleReaction(start, "👍", true, "Ada")
		expect(added).toEqual([{ emoji: "👍", count: 3, mine: true, names: ["Ben", "Mira", "Ada"] }])
		expect(toggleReaction(added, "👍", false, "Ada")).toEqual(start)
		expect(toggleReaction(start, "🎉", true)).toEqual([...start, { emoji: "🎉", count: 1, mine: true }])
		expect(toggleReaction([{ emoji: "🎉", count: 1, mine: true }], "🎉", false)).toEqual([])
		expect(toggleReaction(added, "👍", true, "Ada")).toBe(added)
	})

	it("says how long an agent thought", () => {
		expect(thoughtFor(0.4)).toBe("Thought for 1s")
		expect(thoughtFor(12)).toBe("Thought for 12s")
		expect(thoughtFor(60)).toBe("Thought for 1m")
		expect(thoughtFor(65)).toBe("Thought for 1m 5s")
	})
})
