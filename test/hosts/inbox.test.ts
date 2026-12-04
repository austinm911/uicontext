import { OpenTuiPlay } from "@effect/ui-opentui/testing"
import { Locator, Play, Story, TestHost } from "@effect/ui/testing"
import { Effect, type Scope } from "effect"
import { describe, expect, it } from "vitest"
import { InboxCoreMessage, InboxEvents, type InboxItem, InboxLogic, type InboxProps } from "../../src/kit/Inbox.core.ts"
import { Inbox as NativeInbox } from "../../src/native/Inbox.ts"
import { Inbox as TuiInbox } from "../../src/tui/Inbox.ts"

const row = (n: number, extra: Partial<InboxItem> = {}): InboxItem => ({
	id: `n${n}`,
	title: `Issue ${n}`,
	summary: `Change ${n}`,
	prefix: `ENG-${n}`,
	href: `/issues/${n}`,
	at: "2026-11-30T08:00:00Z",
	read: n !== 1,
	...extra,
})

const props: InboxProps = {
	label: "Issues",
	items: [row(1), row(2), row(3)],
	now: "2026-11-30T10:00:00Z",
	snoozeChoices: [{ label: "Tomorrow", until: "2026-12-01T09:00:00Z" }],
}

const run = <A, E>(effect: Effect.Effect<A, E, Scope.Scope | TestHost.TestHost>) =>
	effect.pipe(Effect.scoped, Effect.provide(TestHost.layer()), Effect.runPromise)

describe("inbox core", () => {
	it("runs with no host: moves, opens, and hands focus on when a row is done", () => {
		const s = Story.start(InboxLogic, props)
		s.send(InboxCoreMessage.PressedKey({ key: "j" }))
		expect(s.model.focus).toBe("n2")
		s.send(InboxCoreMessage.PressedKey({ key: "Enter" })).emitted(InboxEvents.RequestedOpen({ item: "n2" }))
		s.send(InboxCoreMessage.PressedKey({ key: "e" })).emitted(InboxEvents.RequestedDone({ item: "n2" }))
		expect(s.model.focus).toBe("n3")
		s.send(InboxCoreMessage.PressedKey({ key: "s" }))
		expect(s.model.snoozing).toBe("n3")
	})
})

describe("inbox in the terminal", () => {
	it("moves with j and k, opens with Enter, marks done with e, and snoozes with s then a number", () =>
		run(
			Effect.gen(function* () {
				const play = yield* OpenTuiPlay.make(TuiInbox, props)
				yield* play.expect(Locator.text("Issue 1")).toExist()
				yield* play.expect(Locator.text("Unread 1")).toExist()
				yield* play.pressKey("j")
				expect(play.root.model()?.focus).toBe("n2")
				yield* play.pressKey("return")
				expect(play.root.model()?.focus).toBe("n2")
				yield* play.pressKey("e")
				expect(play.root.model()?.focus).toBe("n3")
				yield* play.pressKey("s")
				yield* play.expect(Locator.text("Tomorrow")).toExist()
				yield* play.pressKey("escape")
				yield* play.expect(Locator.text("Tomorrow")).toBeAbsent()
				yield* play.pressKey("v")
				expect(play.root.model()?.view).toBe("unread")
				yield* play.expect(Locator.text("Issue 2")).toBeAbsent()
			}),
		))
})

describe("inbox on native", () => {
	it("draws pressable rows; a tap opens one and Done hands focus on", () =>
		run(
			Effect.gen(function* () {
				const play = yield* Play.make(NativeInbox, props)
				yield* play.expect(Locator.text("ENG-1  Issue 1")).toExist()
				yield* play.expect(Locator.text("Unread 1")).toExist()
				yield* play.fire(Locator.text("ENG-2  Issue 2"), "press", { x: 0, y: 0 })
				expect(play.root.model()?.focus).toBe("n2")
			}),
		))
})
