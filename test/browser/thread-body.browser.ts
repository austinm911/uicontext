import { expect, it } from "vitest"
import { page, userEvent } from "vitest/browser"
import { ThreadBodyHost } from "../thread-body.fixture.ts"
import { mount } from "./harness.ts"

it.each(["light", "dark"] as const)("loads two briefs into independent keyed rows in %s mode", async (appearance) => {
	const { root, dispose } = mount(ThreadBodyHost, { appearance, bodyMessageIds: ["brief-B", "brief-D"], loaded: false })
	try {
		const thread = page.getByRole("list", { name: "Conversation" })
		await expect.element(thread).toBeVisible()
		const rows = () => Array.from(thread.element().children)
		const brief = rows()[1]
		const otherBrief = rows()[3]
		const remove = thread.getByRole("button", { name: "Delete" }).first()
		await expect.element(thread.getByText("Original brief B snapshot")).toBeVisible()
		const originalButton = remove.element() as HTMLButtonElement
		originalButton.focus()
		await expect.element(remove).toHaveFocus()

		// Simulate content arriving independently of the focused message action.
		const loadBrief = page.getByRole("button", { name: "Load brief" }).element() as HTMLButtonElement
		loadBrief.click()
		await expect.element(thread.getByRole("region", { name: "Morning Brief B" })).toBeVisible()
		const secondSummary = thread.getByRole("region", { name: "Morning Brief D" })
		await expect.element(secondSummary).toBeVisible()
		const originalSummary = secondSummary.element()
		expect(root.querySelectorAll("ol")).toHaveLength(1)
		expect(rows().map((row) => row.tagName)).toEqual(["LI", "LI", "LI", "LI", "LI"])
		expect(rows().map((row) => row.textContent)).toEqual([
			expect.stringContaining("Plain reply A"), expect.stringContaining("Delivered brief B"),
			expect.stringContaining("Plain reply C"), expect.stringContaining("Delivered brief D"),
			expect.stringContaining("Pending reply E"),
		])
		expect(rows()[1]).toBe(brief)
		expect(brief?.textContent).toContain("Duet")
		expect(brief?.textContent).toContain("for Reader")
		expect(brief?.textContent).toContain("8:29")
		expect(remove.element()).toBe(originalButton)
		expect(document.activeElement).toBe(originalButton)

		await userEvent.keyboard("{Enter}")
		await expect.element(page.getByText("brief-B", { exact: true })).toBeVisible()
		expect(rows().map((row) => row.textContent)).toEqual([
			expect.stringContaining("Plain reply A"), expect.stringContaining("Plain reply C"),
			expect.stringContaining("Delivered brief D"), expect.stringContaining("Pending reply E"),
		])
		expect(rows()[2]).toBe(otherBrief)
		expect(secondSummary.element()).toBe(originalSummary)
	} finally {
		await dispose()
	}
})
