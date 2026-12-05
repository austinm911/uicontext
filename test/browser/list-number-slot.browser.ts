import { afterEach, expect, it } from "vitest"
import type { Item, Property } from "../../src/domain/Record.ts"
import { RecordList } from "../../src/RecordList.ts"
import { find, mount, spokenName, until } from "./harness.ts"

// A List's number slot fits its widest formatted value, so an amount in dollars isn't cut off, and
// every row's slot has the same width so the amounts line up.

const fields: ReadonlyArray<Property> = [
	{ key: "arr", label: "ARR", kind: "number", format: { style: "currency", currency: "USD", decimals: 2 } },
	{ key: "points", label: "Points", kind: "number" },
]
const records: ReadonlyArray<Item> = [
	{ id: "a", title: "Northwind renewal", values: { arr: 1_250_400, points: 3 } },
	{ id: "b", title: "Halcyon pilot", values: { arr: 950, points: 1 } },
]

let dispose: (() => Promise<void>) | undefined
afterEach(async () => {
	await dispose?.()
	dispose = undefined
})

const cells = (root: HTMLElement, label: string) =>
	Array.from(root.querySelectorAll<HTMLElement>(`[role="gridcell"]`)).filter((c) => c.textContent?.includes(label) === true)

it("sizes a number slot to its widest value, and a column's width wins", async () => {
	const mounted = mount(RecordList, { label: "Deals", records, fields, columns: [{ key: "arr" }, { key: "points", width: 64 }] }, { width: 1100 })
	dispose = mounted.dispose
	const grid = await find(mounted.root, '[role="treegrid"]')
	await until(() => cells(grid, "$1,250,400.00").length === 1, "the widest amount")
	const wide = cells(grid, "$1,250,400.00")[0]!
	const narrow = cells(grid, "$950.00")[0]!
	// the whole amount shows, and both rows' slots line up
	expect(wide.scrollWidth).toBeLessThanOrEqual(wide.clientWidth + 1)
	expect(wide.parentElement!.getBoundingClientRect().width).toBeGreaterThan(48)
	expect(narrow.parentElement!.getBoundingClientRect().width).toBe(wide.parentElement!.getBoundingClientRect().width)
	const points = Array.from(grid.querySelectorAll<HTMLElement>('[role="row"]'))
		.map((row) => Array.from(row.querySelectorAll<HTMLElement>('[role="gridcell"]')).at(-1))
		.find((cell) => cell !== undefined && spokenName(cell) === "Points: 3")
	expect(points?.parentElement?.getBoundingClientRect().width).toBe(64)
})
