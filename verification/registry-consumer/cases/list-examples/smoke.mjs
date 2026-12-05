import assert from "node:assert/strict"

export async function run({ page }) {
	const title = page.getByText("Sign-in link expires before the email arrives")
	await title.waitFor()
	assert.equal(await title.count(), 1)
	await page.getByText("Keyboard shortcuts for triage").waitFor()
	return { journeys: [{ name: "The List docs example shows the issues", passed: true }] }
}
