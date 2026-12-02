import { Layer } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { page, userEvent } from "vitest/browser"
import { SampleLatency } from "../../../src/templates/shared/sample.ts"
import { TeamChat } from "../../../src/templates/team-chat/App.ts"
import { TeamChatRoute } from "../../../src/templates/team-chat/routes.ts"
import { ChatFixture } from "../../../src/templates/team-chat/services/Chat.ts"
import { find, mount, until } from "../harness.ts"

// The team chat as a whole app on its in-memory Router, driven with real keys and clicks: switching
// conversations, sending and editing with Up, reacting, replying in a thread and sending it to the
// channel, and the worst case (long names, a crowd, 1,000 messages) at a phone's width.

let dispose = async () => {}
afterEach(() => dispose())

const start = (options: { readonly route?: TeamChatRoute; readonly width?: number; readonly fixture?: "sample" | "worst" } = {}) => {
	const mounted = mount(TeamChat, options.route === undefined ? {} : { route: options.route }, {
		width: options.width ?? 1280,
		height: 800,
		layer: Layer.mergeAll(Layer.succeed(SampleLatency, 0), Layer.succeed(ChatFixture, options.fixture ?? "sample")),
	})
	dispose = mounted.dispose
	return mounted.root
}
const text = (root: HTMLElement) => root.textContent ?? ""
const conversation = (id: string) => TeamChatRoute.Conversation({ params: { id } })

describe("team chat template", () => {
	it("opens a conversation at its New line, and walks the list with Alt+Down", async () => {
		const root = start({ route: conversation("design-crit") })
		await until(() => text(root).includes("Can you mock the sticky header"), "design-crit loads")
		expect(root.querySelector('[role="separator"][aria-label="3 new messages"]')).not.toBeNull()
		expect(root.querySelector('li[aria-label*="mentions you"]')).not.toBeNull()
		await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}")
		await until(() => text(root).includes("Press embargo lifts"), "Alt+Down opens #launch-q3")
	})

	it("sends, edits the last message with Up, and reacts", async () => {
		const root = start({ route: conversation("eng-platform") })
		const field = await find<HTMLTextAreaElement>(root, 'textarea[aria-label="Message #eng-platform"]')
		await userEvent.click(field)
		await userEvent.keyboard("Retro notes are in the doc{Enter}")
		await until(() => text(root).includes("Retro notes are in the doc"), "the post shows at once")
		await userEvent.keyboard("{ArrowUp}")
		const edit = await find<HTMLTextAreaElement>(root, 'textarea[aria-label="Edit message"]')
		expect(edit.value).toBe("Retro notes are in the doc")
		await userEvent.clear(edit)
		await userEvent.keyboard("Retro notes are in the shared doc{Enter}")
		await until(() => text(root).includes("Retro notes are in the shared doc") && text(root).includes("(edited)"), "the edit shows")
		const row = [...root.querySelectorAll("li")].find((li) => li.textContent?.includes("shared doc"))!
		await userEvent.hover(row)
		await userEvent.click(row.querySelector<HTMLButtonElement>('button[aria-label="React with +1"]')!)
		await until(() => row.querySelector('button[aria-label^="👍 1"]') !== null, "the reaction shows")
	})

	it("replies in a thread and sends the reply to the channel too", async () => {
		const root = start({ route: TeamChatRoute.Thread({ params: { id: "eng-platform", thread: "eng-platform-2" } }) })
		await until(() => text(root).includes("Split done, build #1284 is green"), "the thread loads")
		const reply = await find<HTMLTextAreaElement>(root, 'textarea[aria-label="Reply in thread"]')
		await userEvent.click(reply)
		await userEvent.keyboard("Thanks, updating the preview")
		await userEvent.click(await find(root, 'input[type="checkbox"]'))
		await userEvent.click(reply)
		await userEvent.keyboard("{Enter}")
		await until(() => text(root).includes("Replied to a thread:"), "the reply shows in the channel too")
	})

	it("holds the worst case at a phone's width", async () => {
		const root = start({ route: conversation("load-test"), width: 320, fixture: "worst" })
		await until(() => text(root).includes("Loading earlier messages"), "the newest page of 1,000 loads")
		expect(root.querySelectorAll("li[data-anchor]").length).toBeLessThanOrEqual(61)
		expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth)
		await page.screenshot({ path: "team-chat-worst-320.png" })
		await userEvent.click(await find(root, 'a[aria-label="Back"]'))
		await until(() => text(root).includes("Maximiliana Alexandra Featherstonehaugh-Worthington"), "the list shows the long name")
		expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth)
	})
})
