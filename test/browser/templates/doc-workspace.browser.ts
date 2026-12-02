import { Layer } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { DocWorkspace } from "../../../src/templates/doc-workspace/App.ts"
import { DocWorkspaceRoute } from "../../../src/templates/doc-workspace/routes.ts"
import { SampleLatency } from "../../../src/templates/shared/sample.ts"
import { find, mount, until } from "../harness.ts"

// The doc workspace as a whole app on its in-memory Router: every route renders its screen, the
// page tree's links move between pages, and the trash restores a page.

let dispose = async () => {}
afterEach(() => dispose())

const start = (route?: DocWorkspaceRoute) => {
	const mounted = mount(DocWorkspace, route === undefined ? {} : { route }, { width: 1280, height: 800, layer: Layer.succeed(SampleLatency, 0) })
	dispose = mounted.dispose
	return mounted.root
}
const text = (root: HTMLElement) => root.textContent ?? ""
const title = (root: HTMLElement) =>
	root.querySelector<HTMLTextAreaElement>('textarea[aria-label="Page title"]')?.value ?? root.querySelector<HTMLElement>("h1")?.textContent ?? ""

describe("doc workspace template", () => {
	it("opens on the start page with its database and comments, and follows the tree's links", async () => {
		const root = start()
		await until(() => title(root).includes("Shared docs spec"), "the start page loads")
		await until(() => text(root).includes("Comments anchored to text"), "the inline database shows its tasks")
		await userEvent.click(await find(root, 'button[aria-label^="Comments,"]'))
		await until(() => text(root).includes("The Fieldwork interview said a week"), "the comments panel opens")
		await userEvent.click(await find(root, 'a[href="/pages/p-roadmap"]'))
		await until(() => title(root).includes("Roadmap 2027"), "the roadmap opens")
		expect(text(root)).toContain("Themes for the year, by quarter.")
	})

	it("deep-links to a page, and shows a not-found page for an unknown one", async () => {
		const root = start(DocWorkspaceRoute.Page({ params: { id: "p-oncall" } }))
		await until(() => title(root).includes("On-call handbook"), "the page loads")
		await dispose()
		const missing = start(DocWorkspaceRoute.Page({ params: { id: "nope" } }))
		await until(() => text(missing).includes("This page doesn’t exist"), "the missing page explains itself")
		await dispose()
		const parsed = DocWorkspaceRoute.parse("/nowhere/at/all")
		if (parsed._tag === "None") throw new Error("The catch-all route parses every path.")
		const other = start(parsed.value)
		await until(() => text(other).includes("Page not found"), "the not-found page shows")
	})

	it("restores a page from the trash and opens it", async () => {
		const root = start(DocWorkspaceRoute.Trash())
		await until(() => text(root).includes("Pricing draft (old)"), "the trash lists its page")
		const restore = [...root.querySelectorAll("button")].find((b) => b.textContent === "Restore")
		if (restore === undefined) throw new Error("No restore button.")
		await userEvent.click(restore)
		await until(() => title(root).includes("Pricing draft (old)"), "the restored page opens")
		await until(() => root.querySelector('a[href="/pages/p-pricing-old"]') !== null, "the tree lists it again")
	})

	it("renames the page from its title and the tree follows", async () => {
		const root = start(DocWorkspaceRoute.Page({ params: { id: "p-weekly" } }))
		await until(() => title(root).includes("Weekly notes"), "the page loads")
		const heading = await find<HTMLTextAreaElement>(root, 'textarea[aria-label="Page title"]')
		await userEvent.click(heading)
		await userEvent.keyboard("{End} log")
		await until(() => [...root.querySelectorAll('a[href="/pages/p-weekly"]')].some((a) => a.textContent?.includes("Weekly notes log") === true), "the tree shows the new title")
	})

	it("names a new page first, and keeps fast typing when the person leaves at once", async () => {
		const root = start()
		await until(() => title(root).includes("Shared docs spec"), "the start page loads")
		;(await find<HTMLButtonElement>(root, 'button[aria-label="Add a page inside Product"]')).click()
		await until(() => document.activeElement?.getAttribute("aria-label") === "Page title", "the new page's title has the caret")
		await userEvent.keyboard("Launch plan{Enter}")
		await userEvent.keyboard("Ship on Thursday")
		// straight to another page, before any pause in the typing
		await userEvent.click(await find<HTMLAnchorElement>(root, '[role="tree"] a[href="/pages/p-roadmap"]'))
		await until(() => title(root).includes("Roadmap 2027"), "the other page opens")
		;(await find<HTMLAnchorElement>(root, '[role="tree"] a[href^="/pages/page-"]')).click()
		await until(() => title(root) === "Launch plan", "the new page kept its title")
		await until(() => text(root).includes("Ship on Thursday"), "and its body")
	})

	it("shows who links here, jumps with the switcher, and opens today's note ready to write", async () => {
		const root = start(DocWorkspaceRoute.Page({ params: { id: "p-research" } }))
		await until(() => text(root).includes("Linked from 1 page"), "the backlinks show")
		await userEvent.keyboard("{Meta>}k{/Meta}")
		await userEvent.type(await find<HTMLInputElement>(document.body, 'input[role="combobox"]'), "pollen")
		await userEvent.keyboard("{Enter}")
		await until(() => title(root) === "Interview: Pollen", "the switcher opens the page")
		;(await find<HTMLAnchorElement>(root, 'a[href="/today"]')).click()
		await until(() => (root.querySelector('[data-editor]') ?? null) === document.activeElement && title(root) !== "", "today's note opens with the caret in its body")
		await userEvent.keyboard("Standup")
		await until(() => text(root).includes("Standup"), "writing lands in the note")
	})
})
