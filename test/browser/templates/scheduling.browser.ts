import { Layer } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { SchedulingTemplate } from "../../../src/templates/scheduling/App.ts"
import { SchedulingRoute } from "../../../src/templates/scheduling/routes.ts"
import { SchedulingFixture } from "../../../src/templates/scheduling/services/Scheduling.ts"
import { SampleLatency, SampleOutage } from "../../../src/templates/shared/sample.ts"
import { find, mount, spokenName, until } from "../harness.ts"

// The scheduling template as a whole app on its in-memory Router: an event opens beside itself and
// saves from the editor, a booking page books a time and cancels it, and the worst and empty teams
// hold up.

let dispose = async () => {}
afterEach(() => dispose())

const start = (route?: SchedulingRoute, fixture: "sample" | "worst" | "empty" = "sample", width = 1280, outage = false) => {
	const mounted = mount(SchedulingTemplate, route === undefined ? {} : { route }, {
		width, height: 860, layer: Layer.mergeAll(Layer.succeed(SampleLatency, 0), Layer.succeed(SchedulingFixture, fixture), Layer.succeed(SampleOutage, outage)),
	})
	dispose = mounted.dispose
	return mounted.root
}
const text = (root: HTMLElement) => root.textContent ?? ""

describe("scheduling template", () => {
	it("says so when the calendar can't load, and keeps the frame", async () => {
		const root = start(undefined, "sample", 1280, true)
		await until(() => root.querySelector('[role="alert"]')?.textContent?.includes("load the calendar") === true, "the failure shows")
		expect(text(root)).toContain("Find a time")
		const retry = [...root.querySelectorAll<HTMLButtonElement>('[role="alert"] button')].find((b) => b.textContent === "Try again")
		expect(retry).toBeDefined()
		await userEvent.click(retry!)
		await until(() => root.querySelector('[role="alert"]') !== null, "it fails again, and says so again")
	})

	it("opens an event's details beside it, edits it, and deletes one occurrence of a repeat with Undo", async () => {
		const root = start()
		const focus = await find<HTMLButtonElement>(root, '[data-tg-occurrence="focus"]')
		await userEvent.click(focus)
		const details = await find(document.body, '[role="dialog"]:popover-open')
		expect(details.textContent).toContain("Focus time")
		await userEvent.click([...details.querySelectorAll("button")].find((b) => b.textContent === "Edit")!)
		const title = await find<HTMLInputElement>(document.body, 'input[placeholder="Design review"]')
		await userEvent.clear(title)
		await userEvent.type(title, "Hiring plan")
		await userEvent.click([...document.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent === "Save")!)
		await until(() => spokenName(root.querySelector('[data-tg-occurrence="focus"]') ?? root).startsWith("Hiring plan"), "the edit shows on the grid")
		// a stand-up deleted on its own leaves the rest of the series
		const standups = () => root.querySelectorAll('[data-tg-occurrence^="standup:"]').length
		const before = standups()
		const one = root.querySelector<HTMLButtonElement>('[data-tg-occurrence^="standup:"]')!
		one.focus()
		await userEvent.keyboard("{Delete}")
		// a repeating event asks which ones
		const choices = () => [...document.querySelectorAll<HTMLButtonElement>("button")].map((b) => b.textContent)
		await until(() => choices().includes("This and following events"), "the choice opens")
		expect(choices()).toEqual(expect.arrayContaining(["This event", "This and following events", "All events"]))
		await userEvent.click([...document.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent === "This event")!)
		await until(() => standups() === before - 1, "one stand-up goes")
		const undo = await find<HTMLButtonElement>(document.body, '[aria-label="Notifications"] button:not([aria-label])')
		expect(undo.textContent).toBe("Undo")
		await userEvent.click(undo)
		await until(() => standups() === before, "Undo brings it back")
	})

	it("books a time on a public page, then cancels it from its link", async () => {
		const root = start(SchedulingRoute.Book({ params: { host: "esther", type: "intro" } }))
		const day = await find<HTMLButtonElement>(root, 'table button[aria-pressed="false"]')
		await userEvent.click(day)
		const slot = await find<HTMLButtonElement>(root, '[role="region"] li button')
		await userEvent.click(slot)
		await userEvent.type(await find(root, "#booking-name"), "Lena Fischer")
		await userEvent.type(await find(root, "#booking-email"), "lena@fischer.example")
		await userEvent.click(await find(root, 'button[type="submit"]'))
		await until(() => text(root).includes("You're booked"), "the confirmation shows")
		await userEvent.click([...root.querySelectorAll("a")].find((a) => a.textContent === "Cancel")!)
		await until(() => text(root).includes("Cancel this booking?"), "the cancel page opens")
		await userEvent.click([...root.querySelectorAll("button")].find((b) => b.textContent === "Cancel booking")!)
		await until(() => text(root).includes("Esther has been told."), "it's cancelled")
	})

	it("says when a link is wrong, and when a page is paused", async () => {
		const wrong = start(SchedulingRoute.Book({ params: { host: "esther", type: "nope" } }))
		await until(() => text(wrong).includes("This booking link doesn't work"), "a wrong link says so")
		await dispose()
		const paused = start(SchedulingRoute.Book({ params: { host: "esther", type: "office-hours" } }))
		await until(() => text(paused).includes("Office hours isn't taking bookings"), "a paused page says so")
	})

	it("holds thirty events in a day, and an empty team", async () => {
		const worst = start(undefined, "worst")
		await until(() => worst.querySelectorAll('[data-tg-occurrence^="crowd-"]').length === 30, "every event of the crowded day shows")
		await dispose()
		const empty = start(SchedulingRoute.EventTypes(), "empty")
		await until(() => text(empty).includes("No booking pages yet"), "an empty team gets a next step")
	})
})
