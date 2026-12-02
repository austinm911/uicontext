import { Layer } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { PersonalAssistant } from "../../../src/templates/personal-assistant/App.ts"
import { PersonalAssistantRoute } from "../../../src/templates/personal-assistant/routes.ts"
import { SampleLatency } from "../../../src/templates/shared/sample.ts"
import { find, mount, until } from "../harness.ts"

// The personal assistant as a whole app on its in-memory Router, driven by clicks and keys: the
// active task ticks to an approval, the browser and files show its work, a new task starts, and a
// star moves an assistant.

let dispose = async () => {}
afterEach(() => dispose())

const start = (route?: PersonalAssistantRoute, width = 1440) => {
	const mounted = mount(PersonalAssistant, route === undefined ? {} : { route }, { width, height: 860, layer: Layer.succeed(SampleLatency, 0) })
	dispose = mounted.dispose
	return mounted.root
}
const text = (root: HTMLElement) => root.textContent ?? ""
const button = (root: HTMLElement, label: string | RegExp) =>
	until(() => [...root.querySelectorAll("button")].some((b) => (typeof label === "string" ? b.textContent?.trim() === label : label.test(b.textContent ?? ""))), `a ${label} button`)
		.then(() => [...root.querySelectorAll("button")].find((b) => (typeof label === "string" ? b.textContent?.trim() === label : label.test(b.textContent ?? "")))!)

describe("personal assistant template", () => {
	it("opens the active task, ticks its plan, and matches the payment on approval", async () => {
		const root = start()
		await until(() => text(root).includes("I'll check the invoice"), "the assistant restates the job")
		await until(() => text(root).includes("Found it. Alder paid on Nov 17."), "the outcome arrives")
		expect([...root.querySelectorAll('[aria-label="Plan"] li')].every((li) => li.textContent !== "")).toBe(true)
		await userEvent.click(await button(root, /^Approve/))
		await until(() => text(root).includes("Alder's payment is matched."), "the payment is matched")
	})

	it("shows the browser's tabs and the task's files", async () => {
		const root = start(PersonalAssistantRoute.Task({ params: { task: "alder-4410" } }))
		await until(() => text(root).includes("Transactions · Operating"), "the bank tab opens")
		await userEvent.click(await button(root, /Remittance advice/))
		await until(() => text(root).includes("we paid invoice 4410 on 16 November"), "the remittance shows")
		await userEvent.click(await find(root, 'button[aria-label="Close Remittance advice — 4410"]'))
		await until(() => !text(root).includes("we paid invoice 4410 on 16 November"), "the tab closes")
		await userEvent.click(await button(root, /^Files/))
		await until(() => text(root).includes("Downloaded from the bank"), "the files list where each came from")
	})

	it("starts a new task with the chosen assistant", async () => {
		const root = start(PersonalAssistantRoute.New())
		await userEvent.click(await find(root, 'input[type="radio"][value="personal"]'))
		await userEvent.click(await find(root, "textarea"))
		await userEvent.keyboard("My car insurance renews next month. Find me something cheaper.{Enter}")
		await until(() => text(root).includes("I'll find your current policy"), "the assistant restates the job")
		await until(() => text(root).includes("Renew with Harbor Mutual"), "it asks before buying")
		expect(root.querySelector('a[aria-current="page"]')?.textContent).toContain("My car insurance renews next month")
	})

	it("stars an assistant into Starred", async () => {
		const root = start()
		await userEvent.click(await find(root, 'button[aria-label="Star Purchasing"]'))
		await until(() => root.querySelector('button[aria-label="Star Purchasing"]')?.getAttribute("aria-pressed") === "true", "Purchasing is starred")
		const starred = [...root.querySelectorAll("section")].find((s) => s.querySelector("h2")?.textContent === "Starred")
		expect(starred?.textContent).toContain("Purchasing")
	})

	it("walks a phone from assistants to tasks to a task", async () => {
		const root = start(undefined, 390)
		await userEvent.click(await find(root, 'a[href="/assistants/accounts"]'))
		await until(() => text(root).includes("Chase the 45-day overdues"), "Accounts' tasks show")
		await userEvent.click(await find(root, 'a[href="/tasks/overdues"]'))
		await until(() => text(root).includes("Sent 3 first notices."), "the task opens")
	})
})
