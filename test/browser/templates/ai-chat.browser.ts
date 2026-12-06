import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Layer, Schema } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { ConversationList } from "../../../src/chat/ConversationList.ts"
import { ModelPicker } from "../../../src/chat/ModelPicker.ts"
import { ConversationSummary } from "../../../src/domain/Chat.ts"
import { AiChat } from "../../../src/templates/ai-chat/App.ts"
import { manyConversations, models } from "../../../src/templates/ai-chat/services/seed.ts"
import { AiChatRoute } from "../../../src/templates/ai-chat/routes.ts"
import { SampleLatency, SampleOutage } from "../../../src/templates/shared/sample.ts"
import { find, mount, until } from "../harness.ts"

// The chat app by real input: an answer streams and stops, Try again makes versions to page
// through, an edit branches, a delete undoes; the sidebar with two hundred chats at 320px; the model
// picker from the keyboard.

const mounted: Array<{ dispose: () => Promise<void> }> = []
afterEach(async () => {
	for (const m of mounted.splice(0)) await m.dispose()
})

const start = (width = 1280) => {
	// a millisecond of latency: answers stream a few words at a time, so Stop has something to stop
	const m = mount(AiChat, {}, { width, height: 800, layer: Layer.succeed(SampleLatency, 1) })
	mounted.push(m)
	return m.root
}
const text = (root: HTMLElement) => root.textContent ?? ""
const byLabel = (root: HTMLElement, label: string) => find<HTMLButtonElement>(root, `button[aria-label="${label}"]`)
const idle = (root: HTMLElement) => until(() => root.querySelector('button[aria-label="Send"]') !== null && root.querySelector('button[aria-label="Stop"]') === null, "the answer ends")

describe("ai chat template", () => {
	it("says so when the chat and the sidebar can't load, instead of loading forever", async () => {
		const m = mount(AiChat, { route: AiChatRoute.Chat({ params: { id: "webhook-retries" } }) }, {
			width: 1280, height: 800, layer: Layer.mergeAll(Layer.succeed(SampleLatency, 0), Layer.succeed(SampleOutage, true)),
		})
		mounted.push(m)
		const alerts = () => [...m.root.querySelectorAll('[role="alert"]')].map((a) => a.textContent ?? "")
		await until(() => alerts().some((a) => a.includes("Couldn’t load this chat.")) && alerts().some((a) => a.includes("Couldn’t load your chats.")), "both failures show")
		const retry = [...m.root.querySelectorAll<HTMLButtonElement>('[role="alert"] button')].find((b) => b.textContent === "Try again")
		expect(retry).toBeDefined()
		await userEvent.click(retry!)
		await until(() => alerts().some((a) => a.includes("Couldn’t load this chat.")), "it fails again, and says so again")
	})

	it("streams an answer, makes versions with Try again, and pages through them", async () => {
		const root = start()
		await userEvent.click(await find(root, 'textarea[aria-label="Message the assistant"]'))
		await userEvent.keyboard("Write a retry helper in TypeScript{Enter}")
		await until(() => root.querySelector('button[aria-label="Stop"]') !== null, "Stop shows while it writes")
		await idle(root)
		await until(() => text(root).includes("withRetry"), "the answer has its code")
		expect(root.querySelector("h1")?.textContent).toBe("Write a retry helper in TypeScript")
		await userEvent.click(await byLabel(root, "Try again…"))
		await until(() => [...document.querySelectorAll('[role="menuitem"]')].some((i) => i.textContent === "Try again"), "the menu opens")
		await userEvent.click([...document.querySelectorAll('[role="menuitem"]')].find((i) => i.textContent === "Try again") as HTMLElement)
		await idle(root)
		await until(() => text(root).includes("2 / 2"), "a second version")
		await userEvent.click(await byLabel(root, "Previous version"))
		await until(() => text(root).includes("1 / 2"), "back to the first")
	})

	it("stops an answer and keeps what it wrote", async () => {
		const root = start()
		await userEvent.click(await find(root, 'textarea[aria-label="Message the assistant"]'))
		await userEvent.keyboard("Write the full guide to deploying this{Enter}")
		await until(() => text(root).includes("The complete guide"), "the answer starts")
		await userEvent.click(await byLabel(root, "Stop"))
		await until(() => text(root).includes("Stopped"), "it says it stopped")
		const written = text(root).length
		await new Promise((resolve) => setTimeout(resolve, 300))
		expect(text(root).length).toBe(written)
	})

	it("branches when an earlier message is edited", async () => {
		const root = start()
		const link = () => [...root.querySelectorAll("a")].find((a) => a.textContent === "Retry logic for webhook deliveries")
		await until(() => link() !== undefined, "the chat is listed")
		await userEvent.click(link()!)
		await until(() => text(root).includes("hammer the receiver"), "the chat opens")
		await until(() => [...root.querySelectorAll("button")].some((b) => b.textContent === "Edit"), "Edit shows")
		await userEvent.hover([...root.querySelectorAll("li")].find((li) => li.textContent?.includes("hammer the receiver"))!)
		await userEvent.click([...root.querySelectorAll("button")].find((b) => b.textContent === "Edit")!)
		const field = await find<HTMLTextAreaElement>(root, 'textarea[aria-label="Edit your message"]')
		await userEvent.clear(field)
		await userEvent.type(field, "Write the retry helper in Go instead{Enter}")
		await idle(root)
		await until(() => root.querySelector('[aria-label="Version 2 of 2"]') !== null && text(root).includes("in Go instead"), "the edit is a second version")
	})

	it("deletes a chat from the sidebar and undoes it", async () => {
		const root = start()
		const row = () => [...root.querySelectorAll("li")].find((li) => li.textContent?.startsWith("Lisbon trip"))
		await until(() => row() !== undefined, "the chat is listed")
		await userEvent.click(row()!.querySelector("button")!)
		await userEvent.click([...document.querySelectorAll('[role="menuitem"]')].find((i) => i.textContent === "Delete") as HTMLElement)
		await until(() => row() === undefined, "it leaves the list at once")
		await userEvent.click([...document.querySelectorAll("button")].find((b) => b.textContent === "Undo")!)
		await until(() => row() !== undefined, "Undo brings it back")
	})

	it("runs a suggestion that makes a page, opens it beside the chat, and shows its code and versions", async () => {
		const root = start()
		await userEvent.click(await find(root, 'button[title="Make a landing page for a coffee subscription called Morning Ritual"]'))
		await until(() => root.querySelector('aside iframe[sandbox="allow-scripts"]') !== null, "the page previews beside the chat")
		await idle(root)
		await userEvent.click([...root.querySelectorAll('[role="radio"]')].find((r) => r.textContent === "Code") as HTMLElement)
		await until(() => root.querySelector("aside pre")?.textContent?.includes("<!doctype html>") === true, "Code shows the source")
		await userEvent.click(await find(root, 'textarea[aria-label="Message the assistant"]'))
		await userEvent.keyboard("make it dark{Enter}")
		await idle(root)
		await until(() => text(root).includes("Web page · Version 2"), "the follow-up is version 2")
		await userEvent.click(byLabelSync(root, "Previous version"))
		await until(() => root.querySelector('aside [aria-label="Version 1 of 2"]') !== null, "back to version 1")
		await userEvent.click(root.querySelector<HTMLButtonElement>('aside button[aria-label="Close Morning Ritual landing page"]')!)
		await until(() => root.querySelector("aside iframe, aside pre") === null, "the panel closes")
	})

	it("researches with tool calls that fold, cites sources, and lists them in a panel", async () => {
		const root = start()
		await userEvent.click(await find(root, 'button[title="Research how passkey adoption changed this year"]'))
		await idle(root)
		await until(() => text(root).includes("3 tool calls · 6 sources"), "the calls fold under one line")
		await until(() => root.querySelector('[aria-label^="Source 1: "]') !== null, "markers are source chips")
		await userEvent.click([...root.querySelectorAll("button")].find((b) => b.textContent?.endsWith("6 sources") === true)!)
		await until(() => root.querySelector('aside[aria-label="Sources"] ol') !== null, "the sources open beside the chat")
	})
})

const byLabelSync = (root: HTMLElement, label: string) => root.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!

const ListMessage = UiSchema.TaggedEnum({ Deleted: { id: Schema.String } })
const ListHost = Html.component({ name: "ListHost", model: Schema.Struct({ chats: Schema.Array(ConversationSummary) }), message: ListMessage }).make({
	init: () => ({ chats: manyConversations(Date.parse("2026-11-30T16:00:00Z")).map(({ id, title, updatedAt }) => ({ id, title, updatedAt })) }),
	update: { Deleted: ($, { id }) => $.evolve({ chats: (all) => all.filter((c) => c.id !== id) }) },
	view: (h, model) => ConversationList(h, {
		props: { conversations: model.chats, now: "2026-11-30T16:00:00Z", href: "#:id", timeZone: "UTC" },
		onEmit: { RequestedRename: () => undefined, RequestedPin: () => undefined, RequestedMove: () => undefined, RequestedShare: () => undefined, RequestedDelete: ({ id }) => ListMessage.Deleted({ id }) },
	}),
})

describe("conversation list, worst case", () => {
	it("lists two hundred chats at 320px without overflow, and searches them", async () => {
		const m = mount(ListHost, {}, { width: 320, height: 600 })
		mounted.push(m)
		await until(() => m.root.querySelectorAll("a").length === 200, "two hundred rows")
		const box = m.root.getBoundingClientRect()
		expect([...m.root.querySelectorAll("a")].every((a) => a.getBoundingClientRect().right <= box.right + 1)).toBe(true)
		expect([...m.root.querySelectorAll("h3")].map((h) => h.textContent)).toContain("Yesterday")
		await userEvent.click(await find(m.root, 'input[type="search"]'))
		await userEvent.keyboard("flaky")
		const flaky = manyConversations(0).filter((c) => c.title.includes("flaky")).length
		await until(() => m.root.querySelectorAll("a").length === flaky, `${flaky} matches`)
		await userEvent.keyboard("{Escape}")
		await until(() => m.root.querySelectorAll("a").length === 200, "Escape clears the search")
	})
})

const PickerMessage = UiSchema.TaggedEnum({ Picked: { model: Schema.String } })
const PickerHost = Html.component({ name: "PickerHost", model: Schema.Struct({ model: Schema.String }), message: PickerMessage }).make({
	init: () => ({ model: "quill-4" }),
	update: { Picked: ($, { model }) => $.evolve({ model }) },
	view: (h, model) => ModelPicker(h, { props: { models, value: model.model }, onEmit: { RequestedChange: ({ model: picked }) => PickerMessage.Picked({ model: picked }), RequestedDefault: () => undefined } }),
})

describe("model picker", () => {
	it("searches by what a model does and picks with Enter; an unavailable model can't be picked", async () => {
		const m = mount(PickerHost, {})
		mounted.push(m)
		await userEvent.click(await find(m.root, 'button[aria-label="Model: Quill 4"]'))
		await userEvent.keyboard("files")
		await until(() => document.querySelectorAll('[role="menuitem"]:not([hidden] *)').length > 0, "matches show")
		await userEvent.keyboard("{Enter}")
		await until(() => m.root.querySelector('button[aria-label="Model: Ember Pro"]') !== null, "Ember Pro is picked")
		await userEvent.click(await find(m.root, 'button[aria-label="Model: Ember Pro"]'))
		const atlas = [...document.querySelectorAll('[role="menuitem"]')].find((i) => i.textContent?.startsWith("Atlas Vision"))
		expect(atlas?.getAttribute("aria-disabled")).toBe("true")
		expect(atlas?.textContent).toContain("On the Pro plan")
	})
})
