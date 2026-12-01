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
	return { journeys: [{ name: "registered table tool respects the action allow list", passed: true }] }
}
