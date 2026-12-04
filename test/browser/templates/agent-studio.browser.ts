import { Layer } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { AgentStudio } from "../../../src/templates/agent-studio/App.ts"
import { StudioRoute, workspaceRoute } from "../../../src/templates/agent-studio/routes.ts"
import { SampleLatency } from "../../../src/templates/shared/sample.ts"
import { find, mount, until } from "../harness.ts"

// The agent studio as a whole app on its in-memory Router: the sidebar opens workspaces and moves
// between them with Alt+arrows, a new workspace starts from the keyboard, a line comment goes back
// to the agent and comes back answered, a pull request opens and merges, and a phone shows one
// screen at a time.

let dispose = async () => {}
afterEach(() => dispose())

const start = (route?: StudioRoute, width = 1440) => {
	const mounted = mount(AgentStudio, route === undefined ? {} : { route }, { width, height: 900, layer: Layer.succeed(SampleLatency, 0) })
	dispose = mounted.dispose
	return mounted.root
}
const text = (root: HTMLElement) => root.textContent ?? ""
const heading = (root: HTMLElement) => root.querySelector("main h1")?.textContent ?? ""

describe("agent studio template", () => {
	it("lists workspaces by repository and moves between them with Alt+arrows", async () => {
		const root = start()
		await until(() => text(root).includes("fieldwork/api"), "the workspaces load")
		await userEvent.click(await find(root, 'nav a[href="/w/audit-export"]'))
		await until(() => heading(root) === "Export the audit log as CSV", "the workspace opens")
		expect(root.querySelector('a[href="/w/audit-export"]')?.getAttribute("aria-current")).toBe("page")
		await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}")
		await until(() => heading(root) === "Retry webhook deliveries", "Alt+Down opens the next workspace")
		await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}")
		await until(() => heading(root) === "Export the audit log as CSV", "Alt+Up goes back")
	})

	it("starts a workspace from the keyboard and the agent works in it", async () => {
		const root = start()
		await until(() => text(root).includes("What should an agent work on?"), "home loads")
		await userEvent.keyboard("n")
		const task = await find<HTMLTextAreaElement>(document.body, '[role="dialog"] textarea[aria-label="What should the agent work on?"]')
		await userEvent.type(task, "Add a health check for the queue")
		await userEvent.keyboard("{Enter}")
		await until(() => heading(root) === "Add a health check for the queue", "the new workspace opens")
		await until(() => text(root).includes("Review the diff, leave comments"), "the agent finishes")
		expect(text(root)).toContain("Edited 2 files")
	})

	it("sends a line comment to the agent, which answers it", async () => {
		const root = start(workspaceRoute("webhook-retries", "changes"))
		const add = await find<HTMLButtonElement>(root, '[aria-label="src/webhooks/send.ts"] button[aria-label="Comment on line 5"]')
		await userEvent.click(add)
		const box = await find<HTMLTextAreaElement>(root, 'textarea[aria-label="Comment"]')
		await userEvent.type(box, "Log each retry")
		await userEvent.click([...root.querySelectorAll("button")].find((b) => b.textContent === "Add comment")!)
		await until(() => text(root).includes("not sent yet"), "the draft waits in the review bar")
		const send = [...root.querySelectorAll("button")].find((b) => b.textContent === "Send to agent")!
		await userEvent.click(send)
		await until(() => text(root).includes("Addressed your comment"), "the agent answers")
		// the thread's marker goes quiet; opened, it shows the agent's answer
		await userEvent.click(await find(root, 'button[aria-label="1 comment on line 5, resolved"]'))
		await until(() => text(root).includes("Done: changed line 5 of send.ts"), "the thread shows the answer")
	})

	it("merges a ready pull request", async () => {
		const root = start(workspaceRoute("webhook-retries"))
		await until(() => heading(root) === "Retry webhook deliveries", "the workspace loads")
		const merge = [...root.querySelectorAll("button")].find((b) => b.textContent === "Merge")!
		await userEvent.click(merge)
		await until(() => text(root).includes("Merged #509"), "the row says merged")
	})

	it("shows one screen at a time on a phone", async () => {
		const root = start(undefined, 390)
		await until(() => text(root).includes("fieldwork/web"), "the list shows")
		expect(getComputedStyle(root.querySelector("main")!).display).toBe("none")
		await userEvent.click(await find(root, 'nav a[href="/w/dark-mode"]'))
		await until(() => heading(root) === "Dark mode for settings", "the workspace takes the screen")
		expect(getComputedStyle(root.querySelector('aside[aria-label="Workspaces"]')!).display).toBe("none")
	})

	it("shows not-found pages", async () => {
		const root = start(workspaceRoute("nope"))
		await until(() => text(root).includes("This workspace doesn’t exist"), "the workspace is missing")
		await dispose()
		const parsed = StudioRoute.parse("/nowhere/at/all")
		if (parsed._tag === "None") throw new Error("The catch-all route parses every path.")
		const other = start(parsed.value)
		await until(() => text(other).includes("Page not found"), "the not-found page shows")
	})
})
