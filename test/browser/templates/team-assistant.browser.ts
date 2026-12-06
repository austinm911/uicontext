import { Layer } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { TeamAssistant } from "../../../src/templates/team-assistant/App.ts"
import { TeamAssistantRoute } from "../../../src/templates/team-assistant/routes.ts"
import { SampleLatency, SampleOutage } from "../../../src/templates/shared/sample.ts"
import { find, mount, until } from "../harness.ts"

// The team assistant as a whole app on its in-memory Router: channels, a thread by its link, the
// agent's settings, and a mention of Scout that streams its answer through the sample service.

let dispose = async () => {}
afterEach(() => dispose())

const start = (route?: TeamAssistantRoute, outage = false) => {
	const mounted = mount(TeamAssistant, route === undefined ? {} : { route }, {
		width: 1280, height: 800, layer: Layer.mergeAll(Layer.succeed(SampleLatency, 0), Layer.succeed(SampleOutage, outage)),
	})
	dispose = mounted.dispose
	return mounted.root
}
const text = (root: HTMLElement) => root.textContent ?? ""

describe("team assistant template", () => {
	it("says so when the channel can’t load, and keeps the sidebar", async () => {
		const root = start(undefined, true)
		await until(() => root.querySelector('[role="alert"]')?.textContent?.includes("Couldn’t load #triage") === true, "the failure shows")
		expect(text(root)).toContain("Scout settings")
		const retry = [...root.querySelectorAll<HTMLButtonElement>('[role="alert"] button')].find((b) => b.textContent === "Try again")
		expect(retry).toBeDefined()
		await userEvent.click(retry!)
		await until(() => root.querySelector('[role="alert"]') !== null, "it fails again, and says so again")
	})

	it("opens on the first channel and follows the sidebar's links", async () => {
		const root = start()
		await until(() => text(root).includes("Three new bugs touch checkout"), "triage loads")
		expect(text(root)).toContain("Move 3 issues to Payments")
		await userEvent.click(await find(root, 'a[href="/channels/payments"]'))
		await until(() => text(root).includes("Refund volume is back to normal"), "payments shows")
		await userEvent.click(await find(root, 'a[href="/settings"]'))
		await until(() => text(root).includes("Only answer when mentioned"), "settings show")
	})

	it("deep-links to a thread and closes it back to the channel", async () => {
		const root = start(TeamAssistantRoute.Thread({ params: { channel: "triage", thread: "t2" } }))
		await until(() => text(root).includes("I'm rolling it back now"), "the thread loads")
		await userEvent.keyboard("{Escape}")
		await until(() => !text(root).includes("I'm rolling it back now"), "the thread closes")
	})

	it("asks Scout and streams its answer into the channel", async () => {
		const root = start(TeamAssistantRoute.Channel({ params: { channel: "general" } }))
		await until(() => text(root).includes("Standup moves 15 minutes later"), "general loads")
		const field = await find<HTMLTextAreaElement>(root, 'textarea[aria-label="Message #general"]')
		await userEvent.type(field, "@Scout summarize this channel")
		await userEvent.keyboard("{Escape}{Enter}")
		await until(() => text(root).includes("summarize this channel"), "the post shows at once")
		await until(() => text(root).includes("14 bugs"), "Scout's answer arrives")
	})

	it("approves Scout's request in the timeline", async () => {
		const root = start()
		await until(() => text(root).includes("Move 3 issues to Payments"), "triage loads")
		const approve = [...root.querySelectorAll("button")].find((b) => b.textContent?.startsWith("Approve"))
		if (approve === undefined) throw new Error("No approve button.")
		await userEvent.click(approve)
		await until(() => text(root).includes("Moved 3 issues to Payments"), "Scout reports the move")
	})

	it("shows a not-found page for an unknown channel", async () => {
		const root = start(TeamAssistantRoute.Channel({ params: { channel: "nope" } }))
		await until(() => text(root).includes("This channel doesn’t exist"), "the channel is missing")
	})
})
