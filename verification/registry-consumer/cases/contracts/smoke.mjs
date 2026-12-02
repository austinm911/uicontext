import assert from "node:assert/strict"

async function exercise(page, baseURL, colorScheme, record) {
	await page.emulateMedia({ colorScheme })
	await page.goto(baseURL)

	const notes = page.getByRole("region", { name: "Editable notes" })
	const editor = notes.getByRole("textbox", { name: "Notes" })
	const owned = notes.getByLabel("App-owned note")
	await editor.click()
	await editor.press("End")
	await page.keyboard.type(" draft")
	await owned.getByText("Starting note draft", { exact: true }).waitFor()
	assert.equal(await editor.textContent(), "Starting note draft")
	record("editor", "native typing is echoed to the app immediately")

	await notes.getByRole("button", { name: "Restore revision" }).click()
	await owned.getByText("Restored note", { exact: true }).waitFor()
	await notes.getByRole("button", { name: "Deliver save response" }).click()
	await notes.getByText("Earlier save ignored.", { exact: true }).waitFor()
	assert.equal(await editor.textContent(), "Restored note")
	await editor.click()
	await editor.press("End")
	await page.keyboard.type(" kept")
	await owned.getByText("Restored note kept", { exact: true }).waitFor()
	await notes.getByRole("button", { name: "Deliver save response" }).click()
	await notes.getByText("Draft saved.", { exact: true }).waitFor()
	assert.equal(await editor.textContent(), "Restored note kept")
	record("editor", "an earlier save cannot replace a restored revision, and a current save settles")

	const grid = page.getByRole("grid", { name: "Workflows" })
	const row = (name) => grid.getByRole("row", { name: new RegExp(name, "u") })
	const cell = (name, status) => row(name).getByRole("gridcell", { name: status, exact: true })
	const edit = async (name, current, next) => {
		await cell(name, current).press("F2")
		const input = row(name).getByRole("textbox", { name: "Status" })
		await input.fill(next)
		await input.press("Enter")
	}
	const feedback = page.locator(".feedback")
	await grid.waitFor()
	assert.equal(await page.locator("[data-uicontext-collection]").evaluate((node) => getComputedStyle(node).display), "flex")

	await edit("Daily digest", "Ready", "Paused")
	await feedback.getByText("Status saved.", { exact: true }).waitFor()
	await cell("Daily digest", "Paused").waitFor()
	record("table", "a keyboard edit updates app-owned data through the write service")

	await edit("Billing sync", "Ready", "Paused")
	await feedback.getByText("Status left unchanged.", { exact: true }).waitFor()
	await page.getByText("Billing sync must stay ready.", { exact: true }).waitFor()
	await cell("Billing sync", "Ready").waitFor()
	record("table", "a refused write keeps the authoritative value and explains why")

	await page.waitForFunction(async () =>
		(await document.modelContext?.getTools())?.some(({ name }) => name === "page_act"),
	)
	const execute = (name, input) => page.evaluate(async ({ name, input }) => {
		const context = document.modelContext
		const tool = (await context.getTools()).find((candidate) => candidate.name === name)
		return JSON.parse(await context.executeTool(tool, input))
	}, { name, input })
	const id = "workflows"
	const act = (action, input) => execute("page_act", { steps: [{ id, action, input }] })
	const snapshot = await execute("page_snapshot", {})
	assert.ok(snapshot.components.find((entry) => entry.id === id))
	const query = await execute("page_query", { id, action: "CommittedEdit" })
	assert.equal(query.action.input.properties.item.type, "string")
	assert.ok(Object.hasOwn(query.action.input.properties, "value"))
	const denied = await act("ClickedClearSelection")
	assert.match(denied.results[0].error, /allowed|unavailable/iu)
	const saved = await act("CommittedEdit", { item: "digest", key: "status", value: "Ready" })
	assert.equal(saved.results[0].after.shown.find(({ id }) => id === "digest").values.status, "Ready")
	await cell("Daily digest", "Ready").waitFor()
	record("agent-tools", "discovery returns allowed action inputs and the browser tool follows the same save path")

	const selected = await act("RequestedSelection", { items: ["digest"] })
	assert.deepEqual(selected.results[0].after.selected, ["digest"])
	const name = "archive_selection"
	const input = { action: "archive" }
	const target = { selected: ["digest"] }
	const dialog = page.getByRole("alertdialog", { name: "Archive selected" })
	assert.match((await execute(name, { input })).error, /target|missing/iu)
	assert.match((await execute(name, { input, target: { selected: ["billing"] } })).error, /target|selection|what your input/iu)
	assert.equal(await dialog.count(), 0)
	record("agent-tools", "the named task rejects absent or stale target acknowledgement before showing a dialog")

	await page.evaluate(async ({ name, input, target }) => {
		const context = document.modelContext
		const tool = (await context.getTools()).find((candidate) => candidate.name === name)
		const controller = new AbortController()
		window.cancelTask = () => controller.abort()
		window.taskOutcome = context.executeTool(tool, { input, target }, { signal: controller.signal })
			.then(() => "resolved", (error) => error.name)
	}, { name, input, target })
	// the top-layer <dialog> is a frame with no box of its own: wait for what it shows
	const heading = dialog.getByRole("heading", { name: "Archive selected" })
	await heading.waitFor()
	assert.match(await dialog.innerText(), /digest/u)
	await page.evaluate(() => window.cancelTask())
	assert.equal(await page.evaluate(() => window.taskOutcome), "AbortError")
	await heading.waitFor({ state: "hidden" })
	await row("Daily digest").waitFor()
	record("agent-tools", "cancelling the browser tool removes its pending dialog without an archive")

	const approved = execute(name, { input, target })
	await heading.waitFor()
	// the modal hides the page from the accessibility tree, so find the row by its markup
	const archiveTarget = page.locator('table[aria-label="Workflows"] tbody tr').filter({ hasText: "Daily digest" })
	assert.equal(await archiveTarget.count(), 1)
	await dialog.getByRole("button", { name: "Allow" }).press("Enter")
	assert.ok((await approved).after)
	await row("Daily digest").waitFor({ state: "hidden" })
	await row("Billing sync").waitFor()
	await feedback.getByText("Selection archived.", { exact: true }).waitFor()
	record("agent-tools", "a person’s native confirmation archives only the acknowledged row")
}

export async function run({ page, baseURL }) {
	const pages = [
		{ doc: "editor.md", source: "src/notes.ts", journeys: [] },
		{ doc: "table.md", source: "src/workflows.ts", journeys: [] },
		{ doc: "agent-tools.md", source: "src/entry.ts", journeys: [] },
	]
	for (const colorScheme of ["light", "dark"]) {
		await exercise(page, baseURL, colorScheme, (contract, name) => {
			const target = pages.find(({ doc }) => doc === contract + ".md")
			assert.ok(target)
			target.journeys.push({ name: name + " (" + colorScheme + ")", passed: true })
		})
	}
	return { pages, journeys: pages.flatMap(({ journeys }) => journeys) }
}
