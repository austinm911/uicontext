import { Layer } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { CodingAgent } from "../../../src/templates/coding-agent/App.ts"
import { CodingAgentRoute } from "../../../src/templates/coding-agent/routes.ts"
import { SampleLatency } from "../../../src/templates/shared/sample.ts"
import { find, mount, until } from "../harness.ts"

// The coding agent as a whole app on its in-memory Router: every route renders its screen, the
// sidebar moves between sessions, a gate is approved and the agent finishes, and the workbench's
// panes and the split's keyboard resize work.

let dispose = async () => {}
afterEach(() => dispose())

const start = (route?: CodingAgentRoute) => {
	const mounted = mount(CodingAgent, route === undefined ? {} : { route }, { width: 1280, height: 800, layer: Layer.succeed(SampleLatency, 0) })
	dispose = mounted.dispose
	return mounted.root
}
const text = (root: HTMLElement) => root.textContent ?? ""

describe("coding agent template", () => {
	it("lists the sessions and opens one from the sidebar", async () => {
		const root = start()
		await until(() => text(root).includes("Needs you"), "the sessions load")
		await userEvent.click(await find(root, 'nav a[href="/sessions/search"]'))
		await until(() => text(root).includes("Title search uses the workspace index now"), "the session opens")
		expect(root.querySelector('a[href="/sessions/search"]')?.getAttribute("aria-current")).toBe("page")
	})

	it("approves a gate and the agent opens a pull request", async () => {
		const root = start(CodingAgentRoute.Session({ params: { id: "audit" } }))
		const run = await find<HTMLButtonElement>(root, '[aria-label="Approval: Run a database migration"] button:last-of-type')
		expect(run.textContent).toContain("Run it")
		await userEvent.click(run)
		await until(() => text(root).includes("Opened draft pull request"), "the agent finishes")
		expect(text(root)).toContain("Ready for review")
	})

	it("switches workbench panes, opens a file in a tab and resizes the split", async () => {
		const root = start(CodingAgentRoute.Session({ params: { id: "reminders" } }))
		await until(() => text(root).includes("Uses the same key on retry") || text(root).includes("deliveryKey"), "the session loads")
		const editor = [...root.querySelectorAll<HTMLButtonElement>('[aria-label="Workbench panes"] button')].find((b) => b.textContent === "Editor")!
		await userEvent.click(editor)
		await until(() => root.querySelector('[role="tablist"][aria-label="Open files"]') !== null, "the editor shows")
		const tabs = () => root.querySelectorAll('[role="tablist"][aria-label="Open files"] [role="tab"]').length
		const before = tabs()
		await userEvent.click(await find(root, 'button[aria-label="Close deliver.ts"]'))
		await until(() => tabs() === before - 1, "a tab closes")
		const handle = await find(root, '[role="separator"][aria-label="Resize the timeline"]')
		const width = Number(handle.getAttribute("aria-valuenow"))
		handle.focus()
		await userEvent.keyboard("{ArrowRight}")
		await until(() => Number(handle.getAttribute("aria-valuenow")) > width, "the split widens")
	})

	it("starts a new session and shows its pull request page", async () => {
		const root = start(CodingAgentRoute.NewSession())
		const task = await find<HTMLTextAreaElement>(root, "#new-session-task")
		await userEvent.type(task, "Add a dark theme toggle")
		await userEvent.click(await find(root, 'button[type="submit"]'))
		await until(() => text(root).includes("May I run the test suite?"), "the session opens and asks")
		await dispose()
		const other = start(CodingAgentRoute.PullRequest({ params: { id: "search" } }))
		await until(() => text(other).includes("Files changed"), "the pull request page loads")
		expect(text(other)).toContain("#479")
	})

	it("shows not-found pages", async () => {
		const root = start(CodingAgentRoute.Session({ params: { id: "nope" } }))
		await until(() => text(root).includes("This session doesn’t exist"), "the session is missing")
		await dispose()
		const parsed = CodingAgentRoute.parse("/nowhere/at/all")
		if (parsed._tag === "None") throw new Error("The catch-all route parses every path.")
		const other = start(parsed.value)
		await until(() => text(other).includes("Page not found"), "the not-found page shows")
	})
})
