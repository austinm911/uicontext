import { Layer } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { BotConsole } from "../../../src/templates/bot-console/App.ts"
import { BotConsoleRoute } from "../../../src/templates/bot-console/routes.ts"
import { SampleLatency } from "../../../src/templates/shared/sample.ts"
import { find, mount, until } from "../harness.ts"

// The bot console as a whole app on its in-memory Router: every route renders its screen, the
// sidebar's links and stars work, a message runs a reply, and the memory import adds memories.

let dispose = async () => {}
afterEach(() => dispose())

const start = (route?: BotConsoleRoute) => {
	const mounted = mount(BotConsole, route === undefined ? {} : { route }, { width: 1280, height: 780, layer: Layer.succeed(SampleLatency, 0) })
	dispose = mounted.dispose
	return mounted.root
}
const text = (root: HTMLElement) => root.textContent ?? ""
const at = (bot: string, page: "Skills" | "Routines" | "Memory" | "MemoryImport" | "Settings") => BotConsoleRoute[page]({ params: { bot } })

describe("bot console template", () => {
	it("opens the primary bot's chat and follows the sidebar to every page", async () => {
		const root = start()
		await until(() => text(root).includes("What happened."), "Scout's conversation loads")
		expect(text(root)).toContain("You're watching")
		for (const [href, expected] of [
			["/bots/scout/skills", "Company brief"],
			["/bots/scout/routines", "Morning market brief"],
			["/bots/scout/memory", "Ada follows Northwind"],
			["/bots/scout/settings", "Make purchases"],
		] as const) {
			await userEvent.click(await find(root, `nav a[href="${href}"]`))
			await until(() => text(root).includes(expected), `${href} shows`)
		}
		await userEvent.click(await find(root, 'a[href="/bots/ledger"]'))
		await until(() => text(root).includes("Which invoices are due this week?"), "Ledger's empty chat offers suggestions")
	})

	it("stars another bot as primary", async () => {
		const root = start()
		const star = await find<HTMLButtonElement>(root, 'button[aria-label="Make Relay the primary bot"]')
		await userEvent.click(star)
		await until(() => root.querySelector('button[aria-label="Relay is the primary bot"]')?.getAttribute("aria-pressed") === "true", "Relay is primary")
		expect(root.querySelector('button[aria-label="Scout is the primary bot"]')).toBeNull()
		expect(text(root)).toContain("What happened.")
	})

	it("sends a message and shows the steps and the reply", async () => {
		const root = start(BotConsoleRoute.Chat({ params: { bot: "ledger" } }))
		await until(() => [...root.querySelectorAll("button")].some((b) => b.textContent === "Which invoices are due this week?"), "the suggestions show")
		const suggestion = [...root.querySelectorAll("button")].find((b) => b.textContent === "Which invoices are due this week?")!
		await userEvent.click(suggestion)
		await until(() => text(root).includes("Matched invoices to purchase orders"), "the steps show")
		await until(() => text(root).includes("Three invoices are due this week"), "the reply streams in")
	})

	it("imports memories from a sample export", async () => {
		const root = start(at("scout", "MemoryImport"))
		const sample = await until(() => [...root.querySelectorAll("button")].some((b) => b.textContent === "Use a sample export"), "the import page shows")
			.then(() => [...root.querySelectorAll("button")].find((b) => b.textContent === "Use a sample export")!)
		await userEvent.click(sample)
		await userEvent.click([...root.querySelectorAll("button")].find((b) => b.textContent === "Find memories")!)
		await until(() => text(root).includes("Already known"), "the review marks a known memory")
		const importButton = [...root.querySelectorAll("button")].find((b) => b.textContent?.startsWith("Import 5"))
		if (importButton === undefined) throw new Error("No import button for 5 memories.")
		await userEvent.click(importButton)
		await until(() => text(root).includes("now remembers 5 more things"), "the import finishes")
		await userEvent.click(await find(root, 'a[href="/bots/scout/memory"]:not(nav a)'))
		await until(() => text(root).includes("Never books flights with overnight layovers"), "the memory page lists the import")
	})

	it("shows not-found pages for an unknown bot and path", async () => {
		const root = start(at("nobody", "Skills"))
		await until(() => text(root).includes("This bot doesn't exist"), "the bot is missing")
		await dispose()
		const parsed = BotConsoleRoute.parse("/nowhere/at/all")
		if (parsed._tag === "None") throw new Error("The catch-all route parses every path.")
		const other = start(parsed.value)
		await until(() => text(other).includes("Page not found"), "the not-found page shows")
	})
})
