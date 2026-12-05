import { Layer } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { SampleLatency, SampleOutage } from "../../../src/templates/shared/sample.ts"
import { Tables } from "../../../src/templates/tables/App.ts"
import { TablesRoute } from "../../../src/templates/tables/routes.ts"
import { find, mount, until } from "../harness.ts"

// The database as a whole app on its in-memory Router: every route renders its screen, the
// sidebar's links move between tables and views, the assistant docks beside the records, and a
// record opens on its own page.

let dispose = async () => {}
afterEach(() => dispose())

const start = (route?: TablesRoute, outage = false) => {
	const layer = Layer.mergeAll(Layer.succeed(SampleLatency, 0), Layer.succeed(SampleOutage, outage))
	const mounted = mount(Tables, route === undefined ? {} : { route }, { width: 1280, height: 760, layer })
	dispose = mounted.dispose
	return mounted.root
}
const text = (root: HTMLElement) => root.textContent ?? ""

describe("database template", () => {
	it("opens on the companies grid and follows the sidebar to contacts and a saved view", async () => {
		const root = start()
		await until(() => text(root).includes("Morrow Studio") && root.querySelector('[role="grid"], table') !== null, "the companies load")
		await userEvent.click(await find(root, 'a[href="/tables/contacts"]'))
		await until(() => text(root).includes("Samira Desai"), "the contacts load")
		await userEvent.click(await find(root, 'a[href="/tables/contacts/views/engaged"]'))
		await until(() => (root.querySelector('a[href="/tables/contacts/views/engaged"]')?.getAttribute("aria-current")) === "page", "the view is current")
		expect(text(root)).toContain("Most engaged")
	})

	it("says so when the records can't load, instead of loading forever", async () => {
		const root = start(undefined, true)
		await until(() => root.querySelector('[role="alert"]')?.textContent?.includes("load companies") === true, "the failure shows")
		expect(root.querySelector('[aria-busy="true"]')).toBeNull()
		const retry = [...root.querySelectorAll<HTMLButtonElement>('[role="alert"] button')].find((b) => b.textContent === "Try again")
		expect(retry).toBeDefined()
		await userEvent.click(retry!)
		await until(() => root.querySelector('[role="alert"]') !== null, "it fails again, and says so again")
	})

	it("deep-links to a record page with the records it links to", async () => {
		const root = start(TablesRoute.Record({ params: { table: "companies", id: "c1" } }))
		await until(() => text(root).includes("People at Fieldwork"), "the record loads")
		expect(text(root)).toContain("Samira Desai")
		await userEvent.click(await find(root, 'a[href="/tables/contacts/records/p0"]'))
		await until(() => text(root).includes("Works at"), "the linked contact opens")
	})

	it("opens the intake form view and docks the assistant", async () => {
		const root = start(TablesRoute.View({ params: { table: "companies", view: "intake" } }))
		await until(() => text(root).includes("Tell us about your company"), "the form shows")
		await userEvent.click(await find(root, 'button[aria-label="Assistant"]'))
		await until(() => text(root).includes("Proposed changes") || text(root).includes("Mark Fieldwork as Won"), "the assistant shows its proposals")
	})

	it("shows not-found pages for an unknown record and an unknown path", async () => {
		const root = start(TablesRoute.Record({ params: { table: "companies", id: "nope" } }))
		await until(() => text(root).includes("This company doesn’t exist"), "the record is missing")
		await dispose()
		const parsed = TablesRoute.parse("/nowhere/at/all")
		if (parsed._tag === "None") throw new Error("The catch-all route parses every path.")
		const other = start(parsed.value)
		await until(() => text(other).includes("Page not found"), "the not-found page shows")
	})

	it("creates a company through the dialog", async () => {
		const root = start()
		await until(() => text(root).includes("Morrow Studio"), "the companies load")
		await userEvent.click(await find(root, 'button[aria-label="New company"]'))
		const name = await find<HTMLInputElement>(document.body, "#new-record-name")
		await userEvent.type(name, "Atlas Freight")
		await userEvent.keyboard("{Enter}")
		await until(() => text(root).includes("Atlas Freight"), "the new company is listed")
	})

	it("takes a form submission by its labelled fields, and lists the new company", async () => {
		const root = start(TablesRoute.View({ params: { table: "companies", view: "intake" } }))
		await until(() => text(root).includes("Tell us about your company"), "the form shows")
		const labelled = (name: string) => {
			const label = [...root.querySelectorAll("label")].find((l) => l.textContent?.startsWith(name))
			const control = label === undefined ? null : document.getElementById(label.htmlFor)
			if (!(control instanceof HTMLInputElement || control instanceof HTMLSelectElement)) throw new Error(`${name} labels no control`)
			return control
		}
		await userEvent.type(labelled("Company name"), "Juniper Labs")
		await userEvent.type(labelled("Website"), "juniper.example")
		const industry = labelled("Industry") as HTMLSelectElement
		await userEvent.selectOptions(industry, "Research")
		await userEvent.click(await find(root, 'form button[type="submit"]'))
		await until(() => text(root).includes("Response received"), "the form thanks the person")
		;(await find<HTMLAnchorElement>(root, 'a[href="/tables/companies"]')).click()
		await until(() => text(root).includes("Juniper Labs"), "the submitted company is listed")
	})
})
