import { afterEach, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { DocumentEditor } from "../../www/src/examples/menubar/demo.ts"
import { CanvasMenus } from "../../www/src/examples/menubar/design.ts"
import { find, mount, until } from "./harness.ts"

// Menubar by real input: the arrows along the bar, a menu opened and moved across, a pick, a
// checkbox, and a disabled menu skipped.

const mounted: Array<{ dispose: () => Promise<void> }> = []
afterEach(async () => {
	for (const m of mounted.splice(0)) await m.dispose()
})

const openMenu = (root: Element) => root.querySelector<HTMLElement>("[role=menu][data-open]")
const status = (root: Element) => root.querySelector("p[role=status]")?.textContent ?? ""

it("moves along the bar, opens a menu, crosses to the next with ArrowRight, and picks", async () => {
	const m = mount(DocumentEditor, {}, { width: 700 })
	mounted.push(m)
	const file = await find<HTMLButtonElement>(m.root, "[role=menubar] button[role=menuitem]")
	file.focus()
	await userEvent.keyboard("{ArrowRight}")
	await until(() => document.activeElement?.textContent === "Edit", "ArrowRight moves to Edit")
	expect(openMenu(m.root)).toBeNull()
	await userEvent.keyboard("{Enter}")
	await until(() => openMenu(document.body)?.textContent?.includes("Undo") === true, "Enter opens Edit")
	await userEvent.keyboard("{ArrowRight}")
	await until(() => openMenu(document.body)?.textContent?.includes("Ruler") === true, "ArrowRight opens View")
	await userEvent.keyboard("{ArrowDown}{Enter}")
	await until(() => status(m.root) === "Outline shown." || status(m.root) === "Ruler hidden.", "the checkbox toggles")
	await userEvent.keyboard("{Escape}")
	await until(() => document.activeElement?.textContent === "View", "Escape puts focus back on View")
})

it("opens by click, and a pick closes the menu and reports", async () => {
	const m = mount(DocumentEditor, {}, { width: 700 })
	mounted.push(m)
	await userEvent.click(await find(m.root, "[role=menubar] button[role=menuitem]"))
	const item = () => [...document.querySelectorAll<HTMLElement>("[role=menu][data-open] [role=menuitem]")].find((e) => e.textContent?.startsWith("New"))
	await until(() => item() !== undefined, "File is open")
	await userEvent.click(item()!)
	await until(() => status(m.root) === "New document.", "the pick reports")
})

it("skips a disabled menu", async () => {
	const m = mount(CanvasMenus, {}, { width: 600 })
	mounted.push(m)
	const object = await find<HTMLButtonElement>(m.root, "[role=menubar] button[role=menuitem]")
	object.focus()
	await userEvent.keyboard("{End}")
	await until(() => document.activeElement?.textContent === "Arrange", "End stops at the last menu that can open")
	await userEvent.keyboard("{Enter}")
	await until(() => openMenu(document.body)?.textContent?.includes("Snap to grid") === true, "Arrange opens; Plugins never does")
})
