import assert from "node:assert/strict"

export async function run({ page }) {
	const input = page.getByRole("textbox", { name: "Workflow name" })
	await page.getByText("Workflow name", { exact: true }).click()
	assert.equal(await input.evaluate((field) => field === document.activeElement), true)
	await input.pressSequentially("Daily digest")
	assert.equal(await input.inputValue(), "Daily digest")
	const styles = await input.evaluate((field) => {
		const { minBlockSize, borderTopColor } = getComputedStyle(field)
		return { minBlockSize, borderTopColor }
	})
	assert.deepEqual(styles, { minBlockSize: "36px", borderTopColor: "rgb(120, 120, 120)" }, "compiled FormControls styles")
	return { journeys: [{ name: "labeled native input and compiled StyleX", passed: true }] }
}
