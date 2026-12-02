import assert from "node:assert/strict"

export async function run({ page }) {
	const row = page.getByRole("row", { name: /Daily digest/u })
	await row.waitFor()
	await page.waitForFunction(async () =>
		(await document.modelContext?.getTools())?.some((tool) => tool.name === "page_act"),
	)
	const execute = (steps) => page.evaluate(async (steps) => {
		const context = document.modelContext
		const tool = (await context.getTools()).find((candidate) => candidate.name === "page_act")
		return JSON.parse(await context.executeTool(tool, { steps }))
	}, steps)
	const id = "consumer-table"
	const selection = await execute([{ id, action: "RequestedSelection", input: { items: ["row"] } }])
	assert.deepEqual(selection.results[0].after.selected, ["row"])
	await page.getByRole("toolbar", { name: "Workflows: selected rows" }).waitFor()
	const denied = await execute([{ id, action: "ClickedClearSelection" }])
	assert.match(denied.results[0].error, /allowed|unavailable/iu)
	await page.getByRole("toolbar", { name: "Workflows: selected rows" }).waitFor()
	const archive = { id, action: "ClickedAction", input: { action: "archive" }, target: { selected: ["row"] } }
	const request = execute([archive])
	const dialog = page.getByRole("alertdialog")
	// the top-layer <dialog> is a frame with no box of its own: wait for what it shows
	await dialog.getByRole("heading", { level: 2 }).waitFor()
	const title = await dialog.getByRole("heading", { level: 2 }).textContent()
	if (title !== "Archive selected") {
		await dialog.getByRole("button", { name: "Deny" }).click()
		await request
	}
	assert.equal(title, "Archive selected")
	assert.match(await dialog.innerText(), /It applies to[\s\S]*row/u)
	assert.equal(await page.getByLabel("Archived rows").textContent(), "")
	await dialog.getByRole("button", { name: "Allow" }).press("Enter")
	assert.ok((await request).results[0].after)
	await row.waitFor({ state: "hidden" })
	assert.equal(await page.getByLabel("Archived rows").textContent(), "row")
	return { journeys: [
		{ name: "registered table tool respects the action allow list", passed: true },
		{ name: "confirmation names the app’s action and applies to the acknowledged rows", passed: true },
	] }
}
