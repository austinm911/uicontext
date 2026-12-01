import assert from "node:assert/strict"

export async function run({ page }) {
	const editor = page.getByRole("textbox", { name: "Notes" })
	await editor.click()
	await editor.press("End")
	await page.keyboard.type(" here")
	await page.waitForFunction(() => document.querySelector("output")?.textContent === "Start here")
	assert.equal(await editor.textContent(), "Start here")
	return { journeys: [{ name: "mounted editor types and echoes blocks to its parent", passed: true }] }
}
