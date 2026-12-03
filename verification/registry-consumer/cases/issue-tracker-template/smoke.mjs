import assert from "node:assert/strict"

// The installed task manager runs as an app: it opens on its first view, its sidebar links change
// the URL, a deep link opens an issue, and its agent tools are registered.
export async function run({ page, baseURL }) {
	await page.getByText("Inline errors for expired cards").first().waitFor()
	await page.getByRole("link", { name: /Triage/u }).click()
	await page.waitForURL(`${baseURL}/triage`)
	await page.getByText("Export button does nothing in Safari").first().waitFor()
	await page.waitForFunction(async () =>
		(await document.modelContext?.getTools())?.some((tool) => tool.name === "issue_tracker_open_issue"),
	)
	const opened = await page.evaluate(async () => {
		const context = document.modelContext
		const tool = (await context.getTools()).find((candidate) => candidate.name === "issue_tracker_open_issue")
		return JSON.parse(await context.executeTool(tool, { id: "PLT-44" }))
	})
	assert.ok(!("error" in opened), JSON.stringify(opened))
	await page.waitForURL(`${baseURL}/issues/PLT-44`)
	await page.getByText("Retry failed deliveries at 1, 5 and 30 minutes", { exact: false }).waitFor()
	await page.goto(`${baseURL}/issues/WEB-40`)
	await page.getByText("the button stays disabled until a reload", { exact: false }).waitFor()
	return { journeys: [
		{ name: "installed template routes between its screens", passed: true },
		{ name: "template task tool opens an issue", passed: true },
		{ name: "a deep link opens an issue page", passed: true },
	] }
}
