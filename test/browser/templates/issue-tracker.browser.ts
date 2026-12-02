import { Layer } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { IssueTracker } from "../../../src/templates/issue-tracker/App.ts"
import { IssueTrackerRoute } from "../../../src/templates/issue-tracker/routes.ts"
import { SampleLatency } from "../../../src/templates/shared/sample.ts"
import { find, mount, until } from "../harness.ts"

// The issue tracker as a whole app on its in-memory Router: every route renders its screen, the
// sidebar's links move between them, and an edit goes through the sample service.

let dispose = async () => {}
afterEach(() => dispose())

const start = (route?: IssueTrackerRoute) => {
	const mounted = mount(IssueTracker, route === undefined ? {} : { route }, { width: 1280, height: 760, layer: Layer.succeed(SampleLatency, 0) })
	dispose = mounted.dispose
	return mounted.root
}
const heading = (root: HTMLElement) => root.querySelector('[aria-current="page"]')?.textContent ?? ""
const text = (root: HTMLElement) => root.textContent ?? ""

describe("issue tracker template", () => {
	it("opens on the first view and follows the sidebar's links", async () => {
		const root = start()
		await until(() => text(root).includes("Recover drafts after a tab closes"), "the issues load")
		expect(heading(root)).toContain("All issues")
		const triage = await find<HTMLAnchorElement>(root, 'a[href="/views/triage"]')
		await userEvent.click(triage)
		await until(() => triage.getAttribute("aria-current") === "page", "triage is current")
		await until(() => !text(root).includes("Recover drafts after a tab closes"), "the triage view filters")
		expect(text(root)).toContain("Rate-limit invite emails per workspace")
		await userEvent.click(await find(root, 'a[href="/views/board"]'))
		await until(() => root.querySelector('[aria-label="Done"], [data-column]') !== null || text(root).includes("Done"), "the board shows")
	})

	it("deep-links to an issue page and back to the issues", async () => {
		const root = start(IssueTrackerRoute.Issue({ params: { id: "35" } }))
		await until(() => text(root).includes("Retry deliveries after rate limits"), "the issue loads")
		expect(text(root)).toContain("receiver’s backoff window")
		await userEvent.click(await find(root, 'nav[aria-label="Breadcrumb"] a[href="/"]'))
		await until(() => text(root).includes("Cache avatars between sessions"), "the list shows again")
	})

	it("shows a not-found page for an unknown issue and an unknown path", async () => {
		const root = start(IssueTrackerRoute.Issue({ params: { id: "999" } }))
		await until(() => text(root).includes("This issue doesn’t exist"), "the issue is missing")
		await dispose()
		const parsed = IssueTrackerRoute.parse("/nowhere/at/all")
		if (parsed._tag === "None") throw new Error("The catch-all route parses every path.")
		const other = start(parsed.value)
		await until(() => text(other).includes("Page not found"), "the not-found page shows")
	})

	it("creates an issue through the dialog", async () => {
		const root = start()
		await until(() => text(root).includes("Recover drafts"), "the issues load")
		// a DOM click: the dialog it opens is modal, and a pointer click waits on the page to settle
		;(await find<HTMLButtonElement>(root, 'button[aria-label="New issue"]')).click()
		const title = await find<HTMLInputElement>(document.body, "#new-issue-title")
		await userEvent.type(title, "Write the template docs")
		await userEvent.keyboard("{Enter}")
		await until(() => text(root).includes("Write the template docs"), "the new issue is listed")
		expect(text(root)).toContain("ENG-43")
	})

	it("discusses an issue, changes it from the command menu, and keeps its history", async () => {
		const root = start(IssueTrackerRoute.Issue({ params: { id: "41" } }))
		await until(() => text(root).includes("Rate-limit invite emails per workspace"), "the issue loads")
		const box = await find<HTMLTextAreaElement>(root, 'section[aria-labelledby="issue-41-comments"] textarea')
		await userEvent.click(box)
		await userEvent.keyboard("Start with 50 an hour.")
		await userEvent.keyboard("{Meta>}{Enter}{/Meta}")
		await until(() => root.querySelector('[aria-busy="true"][aria-label="Posting"]') === null && text(root).includes("Start with 50 an hour."), "the comment posts")
		await userEvent.keyboard("{Meta>}k{/Meta}")
		const input = await find<HTMLInputElement>(document.body, 'input[role="combobox"]')
		await userEvent.type(input, "priority low")
		await userEvent.keyboard("{Enter}")
		await until(() => text(root).includes("changed the priority"), "the change shows in the history")
		const history = root.querySelector('section[aria-labelledby="issue-41-activity"]')?.textContent ?? ""
		expect(history).toContain("High")
		expect(history).toContain("Low")
	})

	it("creates with chips and Mod+Enter, keeps going with Create more, and offers to open the new issue", async () => {
		const root = start()
		await until(() => text(root).includes("Recover drafts"), "the issues load")
		;(await find<HTMLButtonElement>(root, 'button[aria-label="New issue"]')).click()
		const title = await find<HTMLInputElement>(document.body, "#new-issue-title")
		await userEvent.type(title, "Cap invite emails")
		const chip = (label: string) => [...document.querySelectorAll<HTMLButtonElement>('[role="group"][aria-label="Fields"] button')].find((b) => b.textContent?.startsWith(label))
		await until(() => chip("Priority:") !== undefined, "the chips show")
		await userEvent.click(chip("Priority:")!)
		const high = [...document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')].find((e) => e.textContent?.trim() === "High")
		if (high === undefined) throw new Error("the priority menu lists High")
		await userEvent.click(high)
		await userEvent.keyboard("{Escape}")
		await until(() => chip("Priority:")?.textContent?.includes("High") === true, "the chip shows the choice")
		await userEvent.click(await find(document.body, 'button[role="switch"]'))
		title.focus()
		await userEvent.keyboard("{Meta>}{Enter}{/Meta}")
		await until(() => text(root).includes("Cap invite emails") && title.value === "", "created, and the title clears for the next one")
		await userEvent.type(title, "Second issue")
		await userEvent.keyboard("{Meta>}{Enter}{/Meta}")
		await until(() => text(root).includes("Second issue"), "the second is created")
		const open = await find<HTMLButtonElement>(document.body, '[aria-label="Notifications"] button')
		expect(document.body.textContent).toContain("Created ENG-44")
		await userEvent.keyboard("{Escape}")
		open.click()
		await until(() => root.querySelector('[aria-current="page"]')?.textContent?.includes("ENG-44") === true, "Open goes to the new issue")
	})
})
