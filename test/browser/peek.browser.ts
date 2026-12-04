import { afterEach, it } from "vitest"
import { userEvent } from "vitest/browser"
import { DueThisWeek } from "../../www/src/examples/peek/on-its-own.ts"
import { find, mount, until } from "./harness.ts"

// Closing a peek hands focus to the record last shown, after j and k have stepped past the one opened.

let dispose = async () => {}
afterEach(() => dispose())

it("returns focus to the row of the record last stepped to", async () => {
	const mounted = mount(DueThisWeek, {}, { height: 700 })
	dispose = mounted.dispose
	const buttons = () => [...mounted.root.querySelectorAll<HTMLButtonElement>("button[aria-label^='Peek at']")]
	await find(mounted.root, "button[aria-label^='Peek at']")
	await userEvent.click(buttons()[0]!)
	const dialog = await find<HTMLElement>(document, "[role='dialog'][aria-labelledby]")
	await until(() => dialog.contains(document.activeElement), "focus moves into the peek")
	await userEvent.keyboard("j")
	await userEvent.keyboard("j")
	await userEvent.keyboard("{Escape}")
	await until(() => document.activeElement === buttons()[2], "focus on the third row's button")
})
