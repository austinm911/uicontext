import { HtmlCommand, HtmlServer } from "@effect/ui/html"
import { Story } from "@effect/ui/testing"
import { Effect } from "effect"
import { describe, expect, it } from "vitest"
import { Inbox, InboxEvents, type InboxItem, InboxMessage, type InboxProps, inboxRows } from "../src/kit/Inbox.ts"

// K-INBOX: views, keys, snooze and done, and the server-rendered rows.

const row = (n: number, extra: Partial<InboxItem> = {}): InboxItem => ({
	id: `n${n}`,
	title: `Task ${n}`,
	summary: `Change ${n}`,
	href: `/t/${n}`,
	at: "2026-11-29T10:00:00Z",
	read: false,
	...extra,
})

const items = [
	row(1, { needsYou: true }),
	row(2, { read: true }),
	row(3, { snoozedUntil: "2026-11-30T09:00:00Z" }),
	row(4, { read: true, needsYou: true, closed: "Answered since" }),
]

const props = (extra: Partial<InboxProps> = {}): InboxProps => ({
	label: "Inbox",
	items,
	now: "2026-11-29T12:00:00Z",
	snoozeChoices: [{ label: "Tomorrow", until: "2026-11-30T09:00:00Z" }],
	...extra,
})

describe("Inbox", () => {
	it("hides snoozed rows until they wake, and filters unread", () => {
		const ids = (view: "all" | "unread" | "snoozed", now?: string) =>
			inboxRows(items, view, now ?? "2026-11-29T12:00:00Z").map((i) => i.id)
		expect(ids("all")).toEqual(["n1", "n2", "n4"])
		expect(ids("unread")).toEqual(["n1"])
		expect(ids("snoozed")).toEqual(["n3"])
		expect(ids("all", "2026-11-30T10:00:00Z")).toEqual(["n1", "n2", "n3", "n4"])
	})

	it("moves with j and k, toggles read with u, and marks done with e, moving on", () => {
		const s = Story.start(Inbox, props())
		s.send(InboxMessage.FocusedItem({ item: "n1" }))
		s.send(InboxMessage.PressedKey({ key: "j" }))
		expect(s.model.focus).toBe("n2")
		s.resolve(HtmlCommand.Focus, { found: true })
		s.send(InboxMessage.PressedKey({ key: "u" }))
		s.emitted(InboxEvents.RequestedRead({ items: ["n2"], read: false }))
		s.send(InboxMessage.PressedKey({ key: "e" }))
		s.emitted(InboxEvents.RequestedDone({ item: "n2" }))
		expect(s.model.focus).toBe("n4")
	})

	it("snoozes only until one of the app's choices, and wakes", () => {
		const s = Story.start(Inbox, props())
		s.send(InboxMessage.PressedKey({ key: "s" }))
		expect(s.model.snoozing).toBe("n1")
		s.send(InboxMessage.ClickedSnooze({ item: "n1", until: "2027-01-01T00:00:00Z" }))
		expect(s.current.emitted).toEqual([])
		s.send(InboxMessage.ClickedSnooze({ item: "n1", until: "2026-11-30T09:00:00Z" }))
		s.emitted(InboxEvents.RequestedSnooze({ item: "n1", until: "2026-11-30T09:00:00Z" }))
		s.send(InboxMessage.ClickedUnsnooze({ item: "n3" }))
		s.emitted(InboxEvents.RequestedSnooze({ item: "n3", until: null }))
	})

	it("wakes a snoozed row with s, as its Wake button does", () => {
		const s = Story.start(Inbox, props())
		s.send(InboxMessage.ChoseView({ view: "snoozed" }))
		s.send(InboxMessage.FocusedItem({ item: "n3" }))
		s.send(InboxMessage.PressedKey({ key: "s" }))
		s.emitted(InboxEvents.RequestedSnooze({ item: "n3", until: null }))
		expect(s.model.snoozing).toBeNull()
	})

	it("marks everything read at once", () => {
		const s = Story.start(Inbox, props())
		s.send(InboxMessage.ClickedMarkAllRead())
		s.emitted(InboxEvents.RequestedRead({ items: ["n1"], read: true }))
	})

	it("renders rows as links with their state in words, and one Tab stop", async () => {
		const { html } = await Effect.runPromise(HtmlServer.renderToHtml(Inbox, props()))
		expect(html).toContain('href="/t/1"')
		expect(html).toContain('aria-label="Unread. Needs you. Change 1: Task 1"')
		expect(html).toContain("Answered since")
		expect(html).not.toContain("Change 3")
		expect(html.match(/tabindex="0"/gu)?.length).toBe(1)
	})
})
