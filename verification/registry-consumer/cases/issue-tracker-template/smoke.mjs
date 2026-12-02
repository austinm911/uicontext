import assert from "node:assert/strict"

// The installed issue tracker runs as an app: it opens on its first view, its sidebar links change
// the URL, a deep link opens an issue, and its agent tools are registered.
export async function run({ page, baseURL }) {
	await page.getByText("Recover drafts after a tab closes").first().waitFor()
	await page.getByRole("link", { name: /Triage/u }).click()
	await page.waitForURL(`${baseURL}/views/triage`)
	await page.getByText("Rate-limit invite emails per workspace").first().waitFor()
	await page.waitForFunction(async () =>
		(await document.modelContext?.getTools())?.some((tool) => tool.name === "issue_tracker_open_issue"),
	)
	const opened = await page.evaluate(async () => {
		const context = document.modelContext
		const tool = (await context.getTools()).find((candidate) => candidate.name === "issue_tracker_open_issue")
		return JSON.parse(await context.executeTool(tool, { id: "35" }))
	})
	assert.ok(!("error" in opened), JSON.stringify(opened))
	await page.waitForURL(`${baseURL}/issues/35`)
	await page.getByText("Retry the delivery using the receiver’s backoff window.").waitFor()
	await page.goto(`${baseURL}/issues/42`)
	await page.getByText("Keep the latest draft available when a tab closes unexpectedly.", { exact: false }).waitFor()
	return { journeys: [
		{ name: "installed template routes between its screens", passed: true },
		{ name: "template task tool opens an issue", passed: true },
		{ name: "a deep link opens an issue page", passed: true },
	] }
}
