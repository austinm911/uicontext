import assert from "node:assert/strict"

export async function run({ page }) {
	const archive = page.getByRole("button", { name: "Archive project…" })
	await archive.click()
	const dialog = page.getByRole("dialog", { name: "Archive this project?" })
	await dialog.waitFor()
	assert.equal(await dialog.getByText("You can restore it any time.", { exact: false }).count(), 1)
	await dialog.getByRole("button", { name: "Archive", exact: true }).click()
	await dialog.waitFor({ state: "hidden" })
	await page.getByRole("button", { name: "Archived" }).waitFor()
	return { journeys: [{ name: "The Dialog docs example opens, confirms and closes", passed: true }] }
}
