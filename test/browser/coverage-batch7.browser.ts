import { afterEach, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { IssueFilters } from "../../www/src/examples/chip/demo.ts"
import { AccountPanel } from "../../www/src/examples/empty-note/demo.ts"
import { TaskGroups } from "../../www/src/examples/group-header/demo.ts"
import { find, mount, until } from "./harness.ts"

// Chips, group headers and empty notes by real input: keys and clicks, asserting what the page shows.

const mounted: Array<{ dispose: () => Promise<void> }> = []
afterEach(async () => {
	for (const m of mounted.splice(0)) await m.dispose()
})

it("removes a filter by its × from the keyboard, and toggles a quick filter", async () => {
	const m = mount(IssueFilters, {}, { width: 600 })
	mounted.push(m)
	const remove = await find<HTMLButtonElement>(m.root, "button[aria-label='Remove Status: Open']")
	remove.focus()
	await userEvent.keyboard("{Enter}")
	await until(() => m.root.querySelector("button[aria-label='Remove Status: Open']") === null, "the filter is gone")
	expect(m.root.querySelectorAll("button[aria-label^='Remove ']")).toHaveLength(3)
	const remote = [...m.root.querySelectorAll<HTMLButtonElement>("button[aria-pressed]")].find((b) => b.textContent === "Has attachments")!
	await userEvent.click(remote)
	await until(() => remote.getAttribute("aria-pressed") === "true", "the quick filter is on")
	await userEvent.click([...m.root.querySelectorAll("button")].find((b) => b.textContent === "Clear all")!)
	await until(() => m.root.textContent?.includes("No filters.") === true, "Clear all empties them")
})

it("folds a group from its header and says so", async () => {
	const m = mount(TaskGroups, {}, { width: 600 })
	mounted.push(m)
	const today = await find<HTMLButtonElement>(m.root, "button[aria-controls='tasks-today']")
	expect(today.getAttribute("aria-expanded")).toBe("true")
	today.focus()
	await userEvent.keyboard(" ")
	await until(() => today.getAttribute("aria-expanded") === "false", "Space folds it")
	expect(m.root.querySelector<HTMLElement>("#tasks-today")!.hidden).toBe(true)
	await userEvent.click(await find(m.root, "button[aria-controls='tasks-done']"))
	await until(() => !m.root.querySelector<HTMLElement>("#tasks-done")!.hidden, "a click opens Done")
})

it("replaces an empty note once its action adds something", async () => {
	const m = mount(AccountPanel, {}, { width: 500 })
	mounted.push(m)
	await userEvent.click([...(await find(m.root, "section")).querySelectorAll("button")].find((b) => b.textContent === "Add a deal")!)
	await until(() => m.root.textContent?.includes("Renewal 2027") === true, "the deal shows")
	expect(m.root.textContent).not.toContain("No open deals")
})
