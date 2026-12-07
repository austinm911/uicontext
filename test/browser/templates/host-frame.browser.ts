import { Layer } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { DocWorkspace } from "../../../src/templates/doc-workspace/App.ts"
import { IssueTracker } from "../../../src/templates/issue-tracker/App.ts"
import { SampleLatency } from "../../../src/templates/shared/sample.ts"
import { find, mount, until } from "../harness.ts"

// A template inside a host's frame (`frame: "host"`) draws no sidebar of its own: the sidebar's
// links become tabs over the page, its saved views, teams and pages go in a ⋯ menu, and its links
// still move its own router.

let dispose = async () => {}
afterEach(() => dispose())

const start = (template: typeof IssueTracker | typeof DocWorkspace) => {
	const mounted = mount(template, { frame: "host" }, { width: 1280, height: 800, layer: Layer.succeed(SampleLatency, 0) })
	dispose = mounted.dispose
	return mounted.root
}
const menuItem = (label: RegExp) =>
	[...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find((item) => label.test(item.textContent?.trim() ?? ""))

describe("templates in a host's frame", () => {
	it("issue tracker: the sidebar's links are tabs, views and teams are under ⋯", async () => {
		const root = start(IssueTracker)
		await until(() => root.querySelector('nav[aria-label="Issues"]') !== null, "the tabs show")
		expect(root.querySelector('nav[aria-label="Northstar navigation"]')).toBeNull()
		const tabs = await find(root, 'nav[aria-label="Issues"]')
		expect(tabs.querySelector('a[href="/cycles"]')).not.toBeNull()
		await until(() => tabs.querySelector('a[aria-current="page"]')?.textContent === "All issues", "the first view is current")

		// a team lives in the ⋯ menu; picking it opens it, and it joins the row as the current tab
		await until(() => root.querySelector('button[aria-label="More in Issues"]') !== null, "the teams load")
		await userEvent.click(await find(root, 'button[aria-label="More in Issues"]'))
		await until(() => menuItem(/^Web$/) !== undefined, "the menu lists the teams")
		await userEvent.click(menuItem(/^Web$/)!)
		await until(() => tabs.querySelector('a[aria-current="page"]')?.textContent === "Web", "the team is the current tab")
	})

	it("issue tracker: keeps its own sidebar by default", async () => {
		const mounted = mount(IssueTracker, {}, { width: 1280, height: 800, layer: Layer.succeed(SampleLatency, 0) })
		dispose = mounted.dispose
		await until(() => mounted.root.querySelector('nav[aria-label="Northstar"]') !== null, "the sidebar shows")
		expect(mounted.root.querySelector('nav[aria-label="Issues"]')).toBeNull()
	})

	it("doc workspace: Home, Inbox, Today and Trash are tabs, every page is under ⋯", async () => {
		const root = start(DocWorkspace)
		await until(() => root.querySelector('nav[aria-label="Pages"]') !== null, "the tabs show")
		expect(root.querySelector('[role="tree"]')).toBeNull()
		const tabs = await find(root, 'nav[aria-label="Pages"]')
		expect(tabs.querySelector('a[href="/today"]')).not.toBeNull()
		await until(() => root.querySelector<HTMLTextAreaElement>('textarea[aria-label="Page title"]')?.value === "Oakline wiki", "Home opens the start page")

		// New page offers the places the sidebar's tree did: a section, or inside the open page
		await userEvent.click([...root.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent?.trim() === "New page")!)
		await until(() => menuItem(/^In Private$/) !== undefined, "New page offers Private")
		await userEvent.keyboard("{Escape}")

		// a subpage names the pages above it, since the menu draws no tree
		await userEvent.click(await find(root, 'button[aria-label="More in Pages"]'))
		await until(() => menuItem(/\/ Shared calendars spec$/) !== undefined, "a subpage shows its path")
	})
})
