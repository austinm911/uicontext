import { Layer } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { PersonalAssistant } from "../../../src/templates/personal-assistant/App.ts"
import { PersonalAssistantRoute } from "../../../src/templates/personal-assistant/routes.ts"
import { SampleLatency } from "../../../src/templates/shared/sample.ts"
import { find, mount, until } from "../harness.ts"

// The personal assistant as a whole app on its in-memory Router: every route renders its screen, the
// sidebar's links move between them, and a question, a task and a decision go through the sample
// service.

let dispose = async () => {}
afterEach(() => dispose())

const start = (route?: PersonalAssistantRoute) => {
	const mounted = mount(PersonalAssistant, route === undefined ? {} : { route }, { width: 1280, height: 800, layer: Layer.succeed(SampleLatency, 0) })
	dispose = mounted.dispose
	return mounted.root
}
const text = (root: HTMLElement) => root.textContent ?? ""

describe("personal assistant template", () => {
	it("opens on Today and follows the sidebar's links to every page", async () => {
		const root = start()
		await until(() => text(root).includes("Morning brief") && text(root).includes("Studio sync"), "today loads")
		expect(text(root)).toContain("2 open tasks · 2 waiting for approval")
		await userEvent.click(await find(root, 'a[href="/chat"]'))
		await until(() => text(root).includes("Chat with Lumen"), "chat shows")
		await userEvent.click(await find(root, 'a[href="/tasks"]'))
		await until(() => text(root).includes("Confirm the venue deposit"), "tasks show")
		await userEvent.click(await find(root, 'nav[aria-label="Lumen"] a[href="/approvals"]'))
		await until(() => text(root).includes("Move workshop prep to 10:30 AM"), "approvals show")
	})

	it("asks the assistant and shows the streamed reply", async () => {
		const root = start(PersonalAssistantRoute.Chat())
		const field = await find<HTMLTextAreaElement>(root, 'textarea[aria-label="Message your assistant"]')
		await until(() => text(root).includes("Morning brief"), "the conversation loads")
		await userEvent.type(field, "What is on my calendar today?")
		await userEvent.keyboard("{Enter}")
		await until(() => text(root).includes("What is on my calendar today?"), "the question shows at once")
		await until(() => text(root).includes("Here’s your schedule today."), "the reply arrives")
		expect(text(root)).toContain("2:00 PM · Design review")
	})

	it("adds a task and checks one off", async () => {
		const root = start(PersonalAssistantRoute.Tasks())
		await until(() => text(root).includes("Review the workshop brief"), "tasks load")
		await userEvent.click(await find(root, "header button"))
		const title = await find<HTMLInputElement>(document.body, "#new-task-title")
		await userEvent.type(title, "Book the train")
		await userEvent.keyboard("{Enter}")
		await until(() => text(root).includes("Book the train"), "the new task is listed")
		await userEvent.click(await find(root, 'ul[aria-label="Open"] input[type="checkbox"]'))
		await until(() => text(root).includes("1 open · 2 done") || text(root).includes("2 open · 2 done"), "a task moves to done")
	})

	it("approves a move and the calendar follows", async () => {
		const root = start(PersonalAssistantRoute.Approvals())
		await until(() => text(root).includes("Move workshop prep to 10:30 AM"), "approvals load")
		const approve = [...root.querySelectorAll("button")].find((b) => b.textContent?.includes("Approve move"))
		if (approve === undefined) throw new Error("No approve button.")
		await userEvent.click(approve)
		await until(() => text(root).includes("10:30 AM") && text(root).includes("1 waiting"), "the move is applied")
	})

	it("shows a not-found page for an unknown path", async () => {
		const parsed = PersonalAssistantRoute.parse("/nowhere")
		if (parsed._tag === "None") throw new Error("The catch-all route parses every path.")
		const root = start(parsed.value)
		await until(() => text(root).includes("Page not found"), "the not-found page shows")
	})
})
