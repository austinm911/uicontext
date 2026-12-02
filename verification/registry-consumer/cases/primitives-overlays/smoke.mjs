import assert from "node:assert/strict"

export async function run({ page, baseURL }) {
	const journeys = []
	for (const theme of ["light", "dark"]) {
		await page.goto(`${baseURL}/?theme=${theme}`)
		const expectState = (text) => page.waitForFunction((t) => document.querySelector("output")?.textContent?.includes(t), text)

		// Switch: Space flips it
		const toggle = page.getByRole("switch", { name: "Weekly digest" })
		await toggle.focus()
		await page.keyboard.press("Space")
		await expectState("digest=true")
		assert.equal(await toggle.getAttribute("aria-checked"), "true")
		// the compiled styles reached the page: the track is a rounded pill
		assert.notEqual(await toggle.evaluate((node) => getComputedStyle(node).borderRadius), "0px")

		// Checkbox: a click on its label ticks it
		await page.getByText("Accept the terms").click()
		await expectState("terms=true")
		assert.equal(await page.getByRole("checkbox", { name: "Accept the terms" }).getAttribute("aria-checked"), "true")
		journeys.push({ name: `switch and checkbox, ${theme}`, passed: true })

		// Menu: a checkbox item stays open, an action closes and posts a toast
		const trigger = page.getByRole("button", { name: "Issue actions" })
		await trigger.focus()
		await page.keyboard.press("ArrowDown")
		const focused = (text) => page.waitForFunction((t) => document.activeElement?.textContent?.trim().startsWith(t), text)
		await focused("Archive")
		await page.keyboard.press("ArrowDown")
		await focused("Pinned")
		await page.keyboard.press("Enter")
		await expectState("pinned=true")
		assert.equal(await page.getByRole("menuitemcheckbox", { name: "Pinned" }).getAttribute("aria-checked"), "true")
		await page.keyboard.press("ArrowUp")
		await focused("Archive")
		await page.keyboard.press("Enter")
		await expectState("last=issue")
		await page.waitForFunction((node) => node === document.activeElement, await trigger.elementHandle())
		journeys.push({ name: `menu items and focus, ${theme}`, passed: true })

		// Toast: announced in a polite region; its action closes it and reaches the app
		const region = page.getByRole("region", { name: "Notifications" })
		assert.equal(await region.getAttribute("aria-live"), "polite")
		await region.getByText("Archived issue").waitFor()
		await region.getByRole("button", { name: "Undo" }).click()
		await expectState("undone=1")
		await region.getByText("Archived issue").waitFor({ state: "detached" })
		journeys.push({ name: `toast action, ${theme}`, passed: true })

		// Sheet: opens as a dialog, Escape closes it and focus returns to its trigger
		const opener = page.getByRole("button", { name: "Open filters" })
		await opener.click()
		// the dialog element is an empty box in the top layer; its popup carries the content
		const title = page.getByRole("dialog", { name: "Filters" }).getByRole("heading", { name: "Filters" })
		await title.waitFor()
		await page.waitForFunction(() => document.activeElement?.closest("dialog") != null)
		await page.keyboard.press("Escape")
		await title.waitFor({ state: "hidden" })
		await page.waitForFunction((node) => node === document.activeElement, await opener.elementHandle())
		journeys.push({ name: `sheet focus, ${theme}`, passed: true })
	}
	return { journeys }
}
