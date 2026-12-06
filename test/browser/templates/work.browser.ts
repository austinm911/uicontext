import { Layer } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { WorkTemplate } from "../../../src/templates/work/App.ts"
import { WorkRoute } from "../../../src/templates/work/routes.ts"
import { SampleLatency, SampleOutage } from "../../../src/templates/shared/sample.ts"
import { find, mount, spokenName, until } from "../harness.ts"

// Work as a whole app on its in-memory Router, driven by clicks and keys: a task starts from the
// home composer, asks to use an app, makes a file you page through in the viewer, and waits for an
// OK; a task becomes recurring; a permission changes what the next task asks.

let dispose = async () => {}
afterEach(() => dispose())

const start = (route?: WorkRoute, width = 1440) => {
	const mounted = mount(WorkTemplate, route === undefined ? {} : { route }, { width, height: 900, layer: Layer.succeed(SampleLatency, 0) })
	dispose = mounted.dispose
	return mounted.root
}
const text = (root: HTMLElement) => root.textContent ?? ""
const button = (root: HTMLElement, label: string | RegExp) => {
	const match = (b: HTMLButtonElement) => {
		const name = spokenName(b)
		return typeof label === "string" ? name === label : label.test(name)
	}
	return until(() => [...root.querySelectorAll("button")].some(match), `a ${label} button`)
		.then(() => [...root.querySelectorAll("button")].find(match)!)
}

describe("work template", () => {
	it("says so when your tasks can't load, instead of loading forever", async () => {
		const mounted = mount(WorkTemplate, {}, { width: 1440, height: 900, layer: Layer.mergeAll(Layer.succeed(SampleLatency, 0), Layer.succeed(SampleOutage, true)) })
		dispose = mounted.dispose
		const alerts = () => [...mounted.root.querySelectorAll('[role="alert"]')].map((a) => a.textContent ?? "")
		await until(() => alerts().some((a) => a.includes("Couldn’t load your tasks.")), "the failure shows")
		const retry = [...mounted.root.querySelectorAll<HTMLButtonElement>('[role="alert"] button')].find((b) => b.textContent === "Try again")
		expect(retry).toBeDefined()
		await userEvent.click(retry!)
		await until(() => alerts().some((a) => a.includes("Couldn’t load your tasks.")), "it fails again, and says so again")
	})

	it("starts a task, asks to use Team chat, makes the deck, and pages through it", async () => {
		const root = start()
		await userEvent.click(await find(root, "textarea"))
		await userEvent.keyboard("Make a deck on Q1 hiring for the offsite{Enter}")
		await until(() => text(root).includes("Work wants to use:"), "it asks to use Team chat")
		await userEvent.click(await button(root, "Allow for this session"))
		await until(() => text(root).includes("Done — the deck is four slides"), "the deck is done")
		await userEvent.click(await button(root, /^Open Q1-Hiring-Offsite\.pptx/))
		const stage = await find(root, '[aria-roledescription="slide viewer"]')
		expect(stage.getAttribute("aria-label")).toContain("slide 1 of 4")
		stage.focus()
		await userEvent.keyboard("{ArrowRight}{ArrowRight}")
		await until(() => stage.getAttribute("aria-label")?.includes("slide 3 of 4") === true, "the viewer pages")
		await userEvent.click(await button(root, "Slide 4"))
		await until(() => stage.getAttribute("aria-label")?.includes("slide 4 of 4") === true, "a thumbnail opens its slide")
		await userEvent.click(await button(root, /^Share/))
		await until(() => text(root).includes("Shared. Your team can comment on it now."), "the approval goes through")
	})

	it("makes a task recurring from its page", async () => {
		const root = start(WorkRoute.Task({ params: { task: "halden-forecast" } }))
		await userEvent.click(await button(root, "Make it recurring"))
		await until(() => text(root).includes("Every week"), "the schedule form opens")
		await userEvent.click(await button(root, "Schedule"))
		await until(() => text(root).includes("Created scheduled task"), "the task notes the schedule")
	})

	it("doesn't ask for an app set to Always allow", async () => {
		const root = start()
		await userEvent.click(await button(root, "Permissions"))
		const chat = await find(document, '[aria-label="Team chat: what the agent may do"]')
		await userEvent.click(chat.querySelector<HTMLElement>('[role="radio"]')!)
		await until(() => chat.querySelector('[role="radio"]')?.getAttribute("aria-checked") === "true", "Team chat is always allowed")
		await userEvent.keyboard("{Escape}")
		await userEvent.click(await find(root, "textarea"))
		await userEvent.keyboard("Make a deck on Q1 hiring{Enter}")
		await until(() => text(root).includes("Done — the deck"), "the deck is done")
		expect(text(root)).not.toContain("Work wants to use:")
	})

	it("opens the reconciliation's sheet and switches sheets", async () => {
		const root = start(WorkRoute.Task({ params: { task: "november-invoices" } }))
		await userEvent.click(await button(root, /^Open November-Reconciliation/))
		await until(() => text(root).includes("Paid twice"), "the first sheet shows")
		const tab = () => [...root.querySelectorAll<HTMLElement>('[role="tab"]')].find((t) => t.textContent === "Matched")
		await until(() => tab() !== undefined, "the Matched tab")
		await userEvent.click(tab()!)
		await until(() => text(root).includes("Kestrel Foods"), "the Matched sheet shows")
	})
})
