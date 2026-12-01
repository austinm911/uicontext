import assert from "node:assert/strict"

export async function run({ page, baseURL }) {
	const journeys = []
	for (const theme of ["light", "dark"]) {
		await page.goto(`${baseURL}/?theme=${theme}`)
		const region = page.getByRole("region", { name: "Conversation history" })
		const log = region.getByRole("log")
		const list = log.getByRole("list", { name: "Messages" })
		const jump = page.getByRole("button", { name: "Jump to latest" })
		const add = page.getByRole("button", { name: "Add reply" })
		await region.waitFor()
		await list.waitFor()
		assert.equal(await log.getAttribute("aria-live"), "polite")
		assert.equal(await region.evaluate((node) => getComputedStyle(node).overflowY), "auto")
		assert.equal(await add.evaluate((node) => node.closest('[role="region"]')), null)
		const measures = () => region.evaluate((node) => ({
			top: node.scrollTop,
			max: node.scrollHeight - node.clientHeight,
			height: node.clientHeight,
		}))
		const following = () => page.waitForFunction(() => {
			const node = document.querySelector('[aria-label="Conversation history"]')
			return node && node.scrollHeight - node.clientHeight - node.scrollTop <= 2
		})
		await following()
		const initial = await measures()
		assert(initial.height > 100 && initial.height < 280, "viewport fits the parent grid row")
		assert(initial.max > 100 && initial.top > 100, "initial viewport is at the latest reply")
		const original = await list.getByText("Reply 1", { exact: true }).elementHandle()
		await region.focus()
		await page.keyboard.press("Home")
		await jump.waitFor()
		await page.waitForFunction(() => document.querySelector('[aria-label="Conversation history"]').scrollTop === 0)
		const reading = await measures()
		await add.click()
		await list.getByText("Reply 13", { exact: true }).waitFor()
		const paused = await measures()
		assert.equal(paused.top, reading.top)
		assert(paused.max > reading.max)
		assert(await original.evaluate((node) => node.isConnected))
		await jump.press("Enter")
		await jump.waitFor({ state: "detached" })
		await following()
		assert(await region.evaluate((node) => node === document.activeElement))
		await add.click()
		await list.getByText("Reply 14", { exact: true }).waitFor()
		await following()
		journeys.push({ name: `Parent-sized conversation viewport in ${theme} mode`, passed: true })
	}
	return { journeys }
}
