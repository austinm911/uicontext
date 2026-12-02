import { Layer } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { BotConsole } from "../../../src/templates/bot-console/App.ts"
import { BotConsoleRoute } from "../../../src/templates/bot-console/routes.ts"
import { SampleLatency } from "../../../src/templates/shared/sample.ts"
import { find, mount, until } from "../harness.ts"

// The bot console as a whole app on its in-memory Router, driven by clicks and keys: approve a
// drafted email, message an agent and take over its screen to sign in, make a routine from the
// chat and edit it, make an agent, and the not-found pages.

let dispose = async () => {}
afterEach(() => dispose())

const start = (route?: BotConsoleRoute, width = 1280) => {
	const mounted = mount(BotConsole, route === undefined ? {} : { route }, { width, height: 820, layer: Layer.succeed(SampleLatency, 0) })
	dispose = mounted.dispose
	return mounted.root
}
const text = (root: HTMLElement) => root.textContent ?? ""
const button = (root: HTMLElement, label: string | RegExp) =>
	until(() => [...root.querySelectorAll("button")].some((b) => (typeof label === "string" ? b.textContent?.trim() === label : label.test(b.textContent ?? ""))), `a ${label} button`)
		.then(() => [...root.querySelectorAll("button")].find((b) => (typeof label === "string" ? b.textContent?.trim() === label : label.test(b.textContent ?? "")))!)
const agent = (id: string) => BotConsoleRoute.Agent({ params: { agent: id } })
const send = async (root: HTMLElement, words: string) => {
	const field = await find<HTMLTextAreaElement>(root, "textarea")
	await userEvent.click(field)
	await userEvent.keyboard(words)
	await userEvent.keyboard("{Enter}")
}

describe("bot console template", () => {
	it("lists agents with their status, and opens the newest conversation beside them", async () => {
		const root = start()
		await until(() => text(root).includes("Inbox at 3. Two need replies."), "the list shows status lines")
		expect(root.querySelector('a[href="/agents/recruiting"]')?.textContent).toContain("Unread")
		// the list's status line says "Morning check-in done" too, so wait on what only the conversation says
		await until(() => text(root).includes("Morning briefing"), "the Chief of Staff's conversation opens")
	})

	it("sends the drafted reply from the Inbox's card", async () => {
		const root = start(agent("inbox"))
		await userEvent.click(await button(root, /^Send/))
		await until(() => text(root).includes("Sent. Inbox is at 2."), "the agent confirms")
		await until(() => text(root).includes("Reply to Priya sent."), "the list's status line moves on")
	})

	it("hands its screen over to sign in, takes it back, and pays on approval", async () => {
		const root = start(agent("bills"))
		await send(root, "Pay this week's supplier invoices")
		await until(() => text(root).includes("Take over my screen"), "the agent asks for the person")
		await userEvent.click(await button(root, "Take over"))
		await until(() => text(root).includes("You have control"), "the person has the screen")
		await userEvent.click(await button(root, "Hand back"))
		await userEvent.click(await button(root, /^Approve & pay/))
		await until(() => text(root).includes("Alder Supply gets $4,182.50"), "the payment goes out")
	})

	it("makes a routine from the chat, then edits and saves it", async () => {
		const root = start(agent("chief"))
		await send(root, "Send me the pipeline numbers every weekday at 9")
		await until(() => text(root).includes("Weekdays at 9:00 AM"), "the routine shows in the panel")
		// the element itself: a locator by its name also matches the list's row while its status line
		// quotes the same words
		;(await find<HTMLAnchorElement>(root, 'aside a[href*="/routines/routine-"]')).click()
		const name = await find<HTMLInputElement>(root, 'input[id$="-name"]')
		expect(name.value).toBe("Send me the pipeline numbers")
		await userEvent.clear(name)
		await userEvent.type(name, "Pipeline numbers")
		await userEvent.click(await button(root, "Add another"))
		await userEvent.keyboard("Fridays")
		await userEvent.click(await button(root, "Save"))
		await until(() => text(root).includes("needs a time"), "a schedule without a time is refused")
		const second = await find<HTMLInputElement>(root, 'input[aria-label="Schedule 2"]')
		await userEvent.clear(second)
		await userEvent.type(second, "Fridays at 4:00 PM")
		await userEvent.keyboard("{Control>}s{/Control}")
		await until(() => [...root.querySelectorAll("aside a")].some((a) => a.textContent?.includes("Pipeline numbers")) || text(root).includes("Pipeline numbers"), "the saved name shows")
		expect([...root.querySelectorAll("button")].some((b) => b.textContent === "Save")).toBe(false)
	})

	it("makes an agent from a suggestion, which starts on its job", async () => {
		const root = start(BotConsoleRoute.New())
		await userEvent.click(await button(root, /^Night Shift/))
		expect((await find<HTMLInputElement>(root, 'input[id$="-name"]')).value).toBe("Night Shift")
		await userEvent.clear(await find<HTMLInputElement>(root, 'input[id$="-name"]'))
		await userEvent.type(await find<HTMLInputElement>(root, 'input[id$="-name"]'), "Inbox")
		await userEvent.click(await button(root, "Get started"))
		await until(() => text(root).includes("You already have an agent called Inbox."), "a taken name is refused")
		await userEvent.clear(await find<HTMLInputElement>(root, 'input[id$="-name"]'))
		await userEvent.type(await find<HTMLInputElement>(root, 'input[id$="-name"]'), "Night Owl")
		await userEvent.click(await button(root, "Get started"))
		await until(() => text(root).includes("Got it: works overnight"), "the new agent takes its job")
	})

	it("shows not-found pages for an unknown agent and path", async () => {
		const root = start(agent("nobody"))
		await until(() => text(root).includes("This agent doesn't exist"), "the agent is missing")
		await dispose()
		const parsed = BotConsoleRoute.parse("/nowhere/at/all")
		if (parsed._tag === "None") throw new Error("The catch-all route parses every path.")
		const other = start(parsed.value)
		await until(() => text(other).includes("Page not found"), "the not-found page shows")
	})
})
