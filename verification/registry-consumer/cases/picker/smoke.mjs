export async function run({ page }) {
	await page.getByRole("button", { name: "Status: Todo" }).press("Enter")
	await page.getByText("Done", { exact: true }).click()
	await page.getByRole("button", { name: "Status: Done" }).waitFor()
	return { journeys: [{ name: "installed picker echoes a selection", passed: true }] }
}
