import { Layer } from "effect"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { page, userEvent } from "vitest/browser"
import { DashboardTemplate } from "../../../src/templates/saas-dashboard/App.ts"
import { SampleLatency, SampleOutage } from "../../../src/templates/shared/sample.ts"
import { find, mount, until } from "../harness.ts"

// The SaaS dashboard on the full frame: an account picked in the sidebar opens in the side panel and
// then in a tab of its own, the status bar opens the shortcuts, and on a phone the drawer gives way
// to the sheet.

let dispose = async () => {}
afterEach(() => dispose())
beforeEach(() => localStorage.clear())

const start = (width = 1280, height = 820, outage = false) => {
	const mounted = mount(DashboardTemplate, {}, { width, height, layer: Layer.mergeAll(Layer.succeed(SampleLatency, 0), Layer.succeed(SampleOutage, outage)) })
	dispose = mounted.dispose
	return mounted.root
}
const tabs = (root: HTMLElement) => [...root.querySelectorAll('[role="tab"]')].map((tab) => tab.textContent)
const account = (root: HTMLElement, name: string) =>
	[...root.querySelectorAll<HTMLElement>('[data-shell-region="sidebar"] button')].find((button) => button.textContent?.includes(name))

describe("SaaS dashboard template", () => {
	it("says so when the overview can't load, and keeps the frame", async () => {
		const root = start(1280, 820, true)
		const alert = () => [...root.querySelectorAll('[role="alert"]')].find((a) => a.textContent?.includes("load the overview"))
		await until(() => alert() !== undefined, "the failure shows")
		expect(root.querySelector('[data-shell-region="sidebar"]')?.textContent).toContain("load accounts")
		const retry = [...alert()!.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent === "Try again")
		expect(retry).toBeDefined()
		await userEvent.click(retry!)
		await until(() => alert() !== undefined, "it fails again, and says so again")
	})

	it("opens a picked account in the side panel, then in a tab of its own", async () => {
		const root = start()
		await until(() => account(root, "Bluefin") !== undefined, "the accounts load")
		expect(tabs(root)).toEqual(["Overview", "Customers", "Billing"])
		await userEvent.click(account(root, "Bluefin")!)
		const panel = await find(root, '[data-shell-region="panel"]')
		await until(() => panel.textContent?.includes("Bluefin Analytics") === true, "the panel shows the account")
		const open = [...panel.querySelectorAll<HTMLElement>("a, button")].find((el) => el.textContent?.includes("Open in a tab"))!
		await userEvent.click(open)
		await until(() => tabs(root).includes("Bluefin Analytics"), "the account opens in a tab")
		expect(root.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toBe("Bluefin Analytics")
		expect(root.querySelector('[data-shell-region="main"]')?.getAttribute("aria-label")).toBe("Bluefin Analytics")
	})

	it("opens the shortcuts from the status bar", async () => {
		const root = start()
		const help = await find<HTMLButtonElement>(root, '[data-shell-region="status"] [data-shell-help]')
		await userEvent.click(help)
		const dialog = page.getByRole("dialog", { name: "Keyboard shortcuts" })
		await expect.element(dialog).toBeVisible()
		await userEvent.keyboard("{Escape}")
		await expect.element(dialog).not.toBeInTheDocument()
	})

	it("closes the drawer when a picked account opens the sheet on a phone", async () => {
		const root = start(390, 760)
		const toggle = await find<HTMLButtonElement>(root, '[data-shell-region="tabs"] button[popovertarget]')
		const sidebar = await find(root, '[data-shell-region="sidebar"]')
		toggle.click()
		await until(() => sidebar.matches(":popover-open"), "the drawer opens")
		await until(() => account(root, "Bluefin") !== undefined, "the accounts load")
		await userEvent.click(account(root, "Bluefin")!)
		const panel = await find(root, '[data-shell-region="panel"]')
		await until(() => !sidebar.matches(":popover-open"), "the drawer gives way to the sheet")
		await until(() => panel.contains(document.activeElement), "the sheet takes focus")
		const rail = root.querySelector('[data-shell-region="rail"]')!.getBoundingClientRect()
		expect(rail.bottom).toBeGreaterThan(root.getBoundingClientRect().bottom - 2)
	})
})
