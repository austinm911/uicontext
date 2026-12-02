import { afterEach, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import type { Item, Property } from "../../src/domain/Record.ts"
import { Timeline } from "../../src/kit/Timeline.ts"
import { find, mount, until } from "./harness.ts"

// A bar moved with the keyboard is read out, and Mod+Z asks for the dates it replaced.

const fields: ReadonlyArray<Property> = [
	{ key: "start", label: "Start", kind: "date" },
	{ key: "target", label: "Target", kind: "date" },
]
const records: ReadonlyArray<Item> = [{ id: "p1", prefix: "PRJ-1", title: "Saved views", values: { start: "2026-12-07", target: "2026-12-18" } }]

let dispose = async () => {}
afterEach(() => dispose())

it("reads out a keyboard move and Mod+Z undoes it", async () => {
	const mounted = mount(Timeline, { label: "Projects", records, fields, view: { start: "start", end: "target" }, from: "2026-11-30", to: "2027-01-31", controls: true }, { width: 900, height: 400 })
	dispose = mounted.dispose
	const bar = await find<HTMLElement>(mounted.root, "[aria-label^='PRJ-1 Saved views']")
	bar.focus()
	await userEvent.keyboard("{ArrowRight}")
	const live = () => mounted.root.querySelector("[aria-live=polite]")?.textContent ?? ""
	await until(() => live().startsWith("PRJ-1 Saved views, Dec 8"), "the move is read out")
	await userEvent.keyboard("{Control>}z{/Control}")
	await until(() => live().startsWith("Undid: PRJ-1 Saved views, Dec 7"), "the undo is read out")
	expect(live()).toContain("Dec 18")
})
