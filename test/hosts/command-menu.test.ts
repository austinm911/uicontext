import { OpenTuiPlay } from "@effect/ui-opentui/testing"
import { Locator, Story, TestHost } from "effect/ui/testing"
import { Effect } from "effect"
import { describe, expect, it } from "vitest"
import { type CommandItem, CommandMenuEvents, CommandMenuLogic, CommandMenuMessage } from "../../src/CommandMenu.core.ts"
import { CommandMenu } from "../../src/tui/CommandMenu.ts"

const commands: ReadonlyArray<CommandItem> = [
	{ id: "new", label: "New issue", group: "Issue", shortcut: ["C"] },
	{ id: "status", label: "Change status…", group: "Issue" },
	{ id: "status:todo", label: "Todo", parent: "status" },
	{ id: "status:done", label: "Done", parent: "status" },
	{ id: "archive", label: "Archive", group: "Issue", disabled: "Only admins" },
	{ id: "go-inbox", label: "Go to inbox", group: "Navigation" },
]

const run = <A, E>(effect: Effect.Effect<A, E, import("effect").Scope.Scope | TestHost.TestHost>) =>
	effect.pipe(Effect.scoped, Effect.provide(TestHost.layer()), Effect.runPromise)

describe("command menu core", () => {
	it("runs with no host: opens, finds a command inside a page, and runs it", () => {
		const s = Story.start(CommandMenuLogic, { commands })
		s.send(CommandMenuMessage.PressedOpenShortcut()).emitted(CommandMenuEvents.RequestedOpen())
		expect(s.model.active).toBe("new")
		s.send(CommandMenuMessage.UpdatedQuery({ query: "done" })).emitted(CommandMenuEvents.RequestedSearch({ query: "done" }))
		expect(s.model.active).toBe("status:done")
		s.send(CommandMenuMessage.PressedKey({ key: "Enter" }))
		s.emitted(CommandMenuEvents.RequestedCommand({ id: "status:done" }), CommandMenuEvents.RequestedClose())
		expect(s.model.open).toBe(false)
	})
})

describe("command menu in the terminal", () => {
	it("opens on Ctrl+K, filters as you type, opens a page, goes back on Esc, and closes", () =>
		run(
			Effect.gen(function* () {
				const play = yield* OpenTuiPlay.make(CommandMenu, { commands, context: "ENG-12" })
				expect(play.root.text()).not.toContain("New issue")
				yield* play.pressKey("k", { ctrl: true })
				yield* play.expect(Locator.text("New issue")).toExist()
				yield* play.expect(Locator.text("Only admins")).toExist()
				yield* play.type("status")
				yield* play.expect(Locator.text("Go to inbox")).toBeAbsent()
				// the highlight skips the disabled row and lands on the page
				yield* play.pressKey("return")
				yield* play.expect(Locator.text("Todo")).toExist()
				expect(play.root.text()).toContain("← Change status")
				yield* play.pressKey("escape")
				yield* play.expect(Locator.text("New issue")).toExist()
				yield* play.pressKey("escape")
				yield* play.expect(Locator.text("New issue")).toBeAbsent()
			}),
		))

	it("moves with the arrows and runs with Enter, and a click runs a row", () =>
		run(
			Effect.gen(function* () {
				const play = yield* OpenTuiPlay.make(CommandMenu, { commands })
				yield* play.pressKey("k", { ctrl: true })
				yield* play.pressKey("down")
				yield* play.pressKey("down")
				// Archive is disabled: down from Change status goes to Go to inbox
				yield* play.pressKey("return")
				expect(play.root.text()).not.toContain("Go to inbox")
				yield* play.pressKey("k", { ctrl: true })
				yield* play.click("New issue")
				expect(play.root.text()).not.toContain("New issue")
			}),
		))
})
