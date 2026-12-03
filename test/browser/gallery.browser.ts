import { afterEach, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { Gallery } from "../../src/kit/Gallery.ts"
import { find, mount } from "./harness.ts"

// Arrow keys move between cards by where they sit, however many columns the width allows.

const records = ["Northwind", "Halcyon", "Bluebird", "Juniper", "Copperline"].map((title, i) => ({ id: `a${i}`, title, values: {} }))

let dispose = async () => {}
afterEach(() => dispose())

it("moves across with Left and Right and between rows with Up and Down", async () => {
	const mounted = mount(Gallery, { label: "Accounts", records, fields: [] }, { width: 820 })
	dispose = mounted.dispose
	const first = await find<HTMLButtonElement>(mounted.root, "button[aria-label='Northwind']")
	const columns = new Set([...mounted.root.querySelectorAll("li")].map((li) => Math.round(li.getBoundingClientRect().left))).size
	first.focus()
	await userEvent.keyboard("{ArrowRight}")
	expect(document.activeElement?.getAttribute("aria-label")).toBe("Halcyon")
	await userEvent.keyboard("{ArrowDown}")
	expect(document.activeElement?.getAttribute("aria-label")).toBe(records[1 + columns]?.title)
	await userEvent.keyboard("{ArrowUp}")
	expect(document.activeElement?.getAttribute("aria-label")).toBe("Halcyon")
	await userEvent.keyboard("{End}")
	expect(document.activeElement?.getAttribute("aria-label")).toBe("Copperline")
	await userEvent.keyboard("{Home}")
	expect(document.activeElement?.getAttribute("aria-label")).toBe("Northwind")
})
