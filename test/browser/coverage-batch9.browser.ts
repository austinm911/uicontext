import { afterEach, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { LabelColor } from "../../www/src/examples/swatch-picker/demo.ts"
import { AssetPicker } from "../../www/src/examples/thumbnail-tile/picker.ts"
import { find, mount, until } from "./harness.ts"

// Swatch picker and thumbnail tiles by real input, asserting what the page shows.

const mounted: Array<{ dispose: () => Promise<void> }> = []
afterEach(async () => {
	for (const m of mounted.splice(0)) await m.dispose()
})

it("moves between swatches with the arrow keys and chooses as it goes", async () => {
	const m = mount(LabelColor, {}, { width: 600 })
	mounted.push(m)
	const blue = await find<HTMLInputElement>(m.root, "input[aria-label='Blue']")
	expect(blue.checked).toBe(true)
	blue.focus()
	await userEvent.keyboard("{ArrowRight}")
	const violet = await find<HTMLInputElement>(m.root, "input[aria-label='Violet']")
	await until(() => violet.checked && document.activeElement === violet, "Right chooses the next swatch")
	await until(() => {
		const preview = m.root.querySelector("p span span")
		return preview !== null && getComputedStyle(preview).backgroundColor === "rgb(124, 58, 237)"
	}, "the preview takes the color")
	await userEvent.click(m.root.querySelector("input[aria-label='Red']")!)
	await until(() => m.root.querySelector<HTMLInputElement>("input[aria-label='Red']")!.checked, "a click chooses too")
})

it("toggles a tile and counts the chosen", async () => {
	const m = mount(AssetPicker, {}, { width: 600 })
	mounted.push(m)
	const tiles = [...m.root.querySelectorAll<HTMLButtonElement>("button[aria-pressed]")]
	expect(tiles).toHaveLength(4)
	expect(tiles[0]!.getAttribute("aria-pressed")).toBe("true")
	tiles[1]!.focus()
	await userEvent.keyboard("{Enter}")
	await until(() => tiles[1]!.getAttribute("aria-pressed") === "true", "Enter chooses the tile")
	expect(m.root.textContent).toContain("Chosen: 2 of 4")
	await userEvent.click(tiles[0]!)
	await until(() => m.root.textContent?.includes("Chosen: 1 of 4") === true, "a click unchooses")
})
