import { Layer } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { AutomationBuilder } from "../../../src/templates/automation-builder/App.ts"
import { WorkflowRoute } from "../../../src/templates/automation-builder/routes.ts"
import { SampleLatency } from "../../../src/templates/shared/sample.ts"
import { find, mount, until } from "../harness.ts"

// The workflow builder as a whole app on its in-memory Router: the list, a workflow's editor and
// its run history each render, a test run opens its run, and a replay adds one.

let dispose = async () => {}
afterEach(() => dispose())

const start = (route?: WorkflowRoute) => {
	const mounted = mount(AutomationBuilder, route === undefined ? {} : { route }, { width: 1280, height: 760, layer: Layer.succeed(SampleLatency, 0) })
	dispose = mounted.dispose
	return mounted.root
}
const text = (root: HTMLElement) => root.textContent ?? ""

describe("workflow builder template", () => {
	it("lists the workflows and opens one's editor and run history", async () => {
		const root = start()
		await until(() => text(root).includes("Weekly pipeline digest") && text(root).includes("Churn alert"), "the workflows load")
		await userEvent.click(await find(root, 'ul[aria-label="Workflows"] a[href="/workflows/lead-intake"]'))
		await until(() => text(root).includes("Fall back to the work email"), "the editor and its assistant show")
		expect(text(root)).toContain("Create contact")
		await userEvent.click(await find(root, 'nav[aria-label="Workflow"] a[href="/workflows/lead-intake/runs"]'))
		await until(() => text(root).includes("The example input doesn’t have an email"), "the run history shows")
	})

	it("tests the workflow and opens the new run", async () => {
		const root = start(WorkflowRoute.Workflow({ params: { id: "pipeline-digest" } }))
		await until(() => text(root).includes("Weekly pipeline digest") && text(root).includes("Every week"), "the editor loads")
		await userEvent.click(await find(root, 'button[aria-label="Test workflow"]'))
		await until(() => text(root).includes("Run history") && (root.querySelector('nav[aria-label="Workflow"] [aria-current="page"]')?.textContent ?? "").includes("Run history"), "the run opens")
		expect(text(root)).toContain("Test")
	})

	it("deep-links to a run and replays it", async () => {
		const root = start(WorkflowRoute.Run({ params: { id: "lead-intake", run: "run-seed-2" } }))
		await until(() => text(root).includes("Missing email"), "the failed run's steps show")
		const replay = Array.from(root.querySelectorAll("button")).find((b) => b.textContent === "Replay")
		if (replay === undefined) throw new Error("No replay button")
		await userEvent.click(replay)
		await until(() => text(root).includes("Replay from the failed step"), "the replay ran")
	})

	it("shows not-found pages for an unknown workflow and an unknown path", async () => {
		const root = start(WorkflowRoute.Workflow({ params: { id: "nope" } }))
		await until(() => text(root).includes("This workflow doesn’t exist"), "the workflow is missing")
		await dispose()
		const parsed = WorkflowRoute.parse("/nowhere/at/all")
		if (parsed._tag === "None") throw new Error("The catch-all route parses every path.")
		const other = start(parsed.value)
		await until(() => text(other).includes("Page not found"), "the not-found page shows")
	})
})
