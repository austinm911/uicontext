import { OpenTuiTest } from "@effect/ui-opentui/testing"
import { Effect } from "effect"
import { App } from "./App.ts"

// bun run terminal:frames: drives the demo on the terminal renderer with no terminal attached, one
// step at a time, and prints the screen after each step as text. The same session `bun run
// terminal` shows, for a review or a diff.

type Step = readonly [label: string, act: (app: OpenTuiTest.MountedApp<unknown, never, unknown>) => Effect.Effect<void>]

const type = (text: string) => (app: OpenTuiTest.MountedApp<unknown, never, unknown>) => app.typeText(text)
const press = (key: string, modifiers?: { readonly ctrl?: boolean }) => (app: OpenTuiTest.MountedApp<unknown, never, unknown>) =>
	app.pressKey(key, modifiers)
const wait = (millis: number) => () => Effect.promise(() => new Promise<void>((resolve) => setTimeout(resolve, millis)))

const steps: ReadonlyArray<Step> = [
	["start: the issue list has the keyboard", () => Effect.void],
	["j moves down; the highlighted row shows its status and owner", press("j")],
	["Enter opens ENG-15: the chat and the palette now act on it", (app) => app.pressEnter],
	["Ctrl+K opens the command palette, about the open issue", press("k", { ctrl: true })],
	["typing filters", type("assign")],
	["Enter opens the Assign to page", (app) => app.pressEnter],
	["typing filters the page", type("sco")],
	["Enter runs it: ENG-15 is assigned to Scout, with an undo", (app) => app.pressEnter],
	["e marks the highlighted issue done", press("e")],
	["z undoes it", press("z")],
	["Tab gives the chat the keyboard", press("\t")],
	["typing a message", type("What's blocking this?")],
	["Enter sends it; Scout is thinking", (app) => app.pressEnter],
	["Scout answers", wait(1200)],
]

const width = 110

Effect.gen(function* () {
	const app = yield* OpenTuiTest.mount(App, {}, { width, height: 32 })
	for (const [label, act] of steps) {
		yield* act(app as unknown as OpenTuiTest.MountedApp<unknown, never, unknown>)
		yield* app.settle
		const frame = yield* app.render
		console.log(`──── ${label} ${"─".repeat(Math.max(0, width - label.length - 6))}\n${frame.trimEnd()}`)
	}
}).pipe(Effect.scoped, Effect.runPromise)
