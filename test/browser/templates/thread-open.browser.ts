import { Layer } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { AgentStudio } from "../../../src/templates/agent-studio/App.ts"
import { workspaceRoute } from "../../../src/templates/agent-studio/routes.ts"
import { BotsTemplate } from "../../../src/templates/bot-console/App.ts"
import { BotsRoute } from "../../../src/templates/bot-console/routes.ts"
import { SampleLatency } from "../../../src/templates/shared/sample.ts"
import { TeamAssistant } from "../../../src/templates/team-assistant/App.ts"
import { TeamChat } from "../../../src/templates/team-chat/App.ts"
import { ChatFixture, ChatKeeps } from "../../../src/templates/team-chat/services/Chat.ts"
import { WorkTemplate } from "../../../src/templates/work/App.ts"
import { WorkRoute } from "../../../src/templates/work/routes.ts"
import { mount, until } from "../harness.ts"

// Every conversation opens on a whole message: at the first unread one, or at the bottom with no
// message cut by the top edge (or hidden under the sticky date).

let dispose = async () => {}
afterEach(() => dispose())

const latency = Layer.succeed(SampleLatency, 0)
const threads = [
	{ name: "Team chat #general", open: () => mount(TeamChat, {}, { width: 1280, height: 800, layer: Layer.mergeAll(latency, Layer.succeed(ChatFixture, "sample"), Layer.succeed(ChatKeeps, false)) }) },
	{ name: "Team assistant #triage", open: () => mount(TeamAssistant, {}, { width: 1280, height: 800, layer: latency }) },
	{ name: "Work, an unread task", open: () => mount(WorkTemplate, { route: WorkRoute.Task({ params: { task: "november-invoices" } }) }, { width: 1280, height: 640, layer: latency }) },
	{ name: "Agent studio, a workspace that needs you", open: () => mount(AgentStudio, { route: workspaceRoute("audit-export") }, { width: 1280, height: 640, layer: latency }) },
	{ name: "Bots, a bot waiting for an OK", open: () => mount(BotsTemplate, { route: BotsRoute.Bot({ params: { bot: "pip" } }) }, { width: 1280, height: 820, layer: latency }) },
	{ name: "Bots, an unread report", open: () => mount(BotsTemplate, { route: BotsRoute.Bot({ params: { bot: "sol" } }) }, { width: 1280, height: 820, layer: latency }) },
]

/** How far the first row in view starts above the visible top, or 0 when it starts whole. */
const cutAtTop = (viewport: HTMLElement) => {
	const top = viewport.getBoundingClientRect().top + (Number.parseFloat(getComputedStyle(viewport).scrollPaddingTop) || 0)
	const first = [...viewport.querySelectorAll("[data-anchor]")].map((row) => row.getBoundingClientRect()).find((row) => row.bottom > top + 1)
	return first === undefined ? 0 : Math.max(0, top - first.top)
}

describe("a conversation opens on a whole message", () => {
	it.each(threads)("$name", async ({ open }) => {
		const mounted = open()
		dispose = mounted.dispose
		let viewport: HTMLElement | undefined
		await until(() => {
			viewport = [...mounted.root.querySelectorAll<HTMLElement>('[role="region"]')].find((r) => r.querySelector("[data-anchor]") !== null)
			return viewport !== undefined && viewport.clientHeight > 0
		}, "the conversation")
		// let fonts and late rows settle
		await new Promise((resolve) => setTimeout(resolve, 300))
		expect(cutAtTop(viewport!)).toBeLessThanOrEqual(2)
	})
})
