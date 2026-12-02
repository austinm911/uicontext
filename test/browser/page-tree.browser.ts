import { afterEach, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { PageTree } from "../../src/kit/PageTree.ts"
import { find, mount, until } from "./harness.ts"

// A tree of pages is one Tab stop: a row's ⋯ menu opens with Shift+F10 and gives focus back to the row.

const pages = [
	{ id: "handbook", title: "Team handbook", section: "workspace" as const },
	{ id: "onboarding", title: "Onboarding", parent: "handbook" },
	{ id: "time-off", title: "Time off", parent: "handbook" },
]

let dispose = async () => {}
afterEach(() => dispose())

it("keeps row menus out of the Tab order and returns focus to the row from one", async () => {
	const mounted = mount(PageTree, { label: "Pages", pages, current: "onboarding" }, { width: 320 })
	dispose = mounted.dispose
	const row = await find<HTMLElement>(mounted.root, "[role=treeitem][aria-current=page]")
	const menuButtons = [...mounted.root.querySelectorAll<HTMLButtonElement>("button[aria-label^='Actions for']")]
	expect(menuButtons.length).toBeGreaterThan(0)
	expect(menuButtons.every((b) => b.tabIndex === -1)).toBe(true)
	row.focus()
	await userEvent.keyboard("{Shift>}{F10}{/Shift}")
	await until(() => document.activeElement?.closest("[role=menu]") !== null, "the row's menu opens")
	await userEvent.keyboard("{Escape}")
	await until(() => document.activeElement === row, "focus is back on the row")
})
