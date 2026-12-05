import { afterEach, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { DesignReview } from "../../www/src/examples/image-annotator/demo.ts"
import { RevenueByRegion } from "../../www/src/examples/pivot-table/demo.ts"
import { AgentRunTrace } from "../../www/src/examples/trace-view/demo.ts"
import { SlowRequest } from "../../www/src/examples/trace-view/request.ts"
import { find, mount, until } from "./harness.ts"

// Trace view, pivot table and image annotator by real input, asserting what the page shows.

const mounted: Array<{ dispose: () => Promise<void> }> = []
afterEach(async () => {
	for (const m of mounted.splice(0)) await m.dispose()
})

const page = (view: (h: Html.H<never>) => unknown) =>
	Html.component({ name: "Page", model: Schema.Struct({}), message: Schema.Never }).make({ init: () => ({}), update: ($) => $.model, view: (h) => view(h as never) as never })

const item = (root: HTMLElement, name: string) => [...root.querySelectorAll<HTMLElement>("[role=treeitem]")].find((li) => li.querySelector("[title]")?.getAttribute("title") === name)

it("walks a trace with the keyboard and shows the chosen step", async () => {
	const m = mount(page(AgentRunTrace), {}, { width: 1000 })
	mounted.push(m)
	const top = await find<HTMLElement>(m.root, "[role=treeitem][tabindex='0']")
	top.focus()
	await userEvent.keyboard("{ArrowDown}{ArrowDown}")
	await until(() => document.activeElement === item(m.root, "get_jobs"), "Down moves to get_jobs")
	await userEvent.keyboard("{ArrowRight}{Enter}")
	await until(() => document.activeElement === item(m.root, "SELECT export_jobs") && m.root.querySelector("[role=alert]")?.textContent?.includes("statement timeout") === true, "Right steps in, Enter shows the failure")
	await userEvent.keyboard("{ArrowLeft}{ArrowLeft}")
	await until(() => item(m.root, "get_jobs")?.getAttribute("aria-expanded") === "false", "Left steps out, then closes")
	expect(item(m.root, "SELECT export_jobs")).toBeUndefined()
	await userEvent.click(item(m.root, "plan")!)
	await until(() => m.root.textContent?.includes("1,840 in · 212 out") === true, "a click shows a model call's tokens")
})

it("opens a closed step to its children", async () => {
	const m = mount(page(SlowRequest), {}, { width: 1000 })
	mounted.push(m)
	const board = await find<HTMLElement>(m.root, "[role=treeitem][aria-expanded='false']")
	expect(m.root.querySelectorAll("[role=treeitem]")).toHaveLength(4)
	board.focus()
	await userEvent.keyboard("{ArrowRight}")
	await until(() => m.root.querySelectorAll("[role=treeitem]").length === 16, "its twelve queries show")
})

it("regroups and sorts a pivot", async () => {
	const m = mount(page(RevenueByRegion), {}, { width: 1000 })
	mounted.push(m)
	const rowsSelect = await find<HTMLSelectElement>(m.root, "select#pivot-rows")
	expect([...m.root.querySelectorAll("tbody th")].map((th) => th.textContent)).toEqual(["North America", "Europe", "Asia Pacific", "Latin America"])
	const totalHead = [...m.root.querySelectorAll<HTMLButtonElement>("thead button")].find((b) => b.textContent === "Total")!
	await userEvent.click(totalHead)
	await until(() => totalHead.closest("th")?.getAttribute("aria-sort") === "descending", "the first press sorts largest first")
	const totals = [...m.root.querySelectorAll("tbody tr")].map((tr) => Number(tr.lastElementChild!.textContent!.replace(/\D/g, "")))
	expect(totals).toEqual([...totals].sort((a, b) => b - a))
	await userEvent.selectOptions(rowsSelect, "plan")
	await until(() => [...m.root.querySelectorAll("tbody th")].map((th) => th.textContent).join() === "Team,Business,Enterprise", "rows follow the new field, in its order")
	await userEvent.selectOptions(m.root.querySelector<HTMLSelectElement>("select#pivot-value")!, "\u0000none")
	await until(() => m.root.querySelector("tfoot td:last-child")?.textContent === "160", "no value counts records")
})

/** Where a pin sits, in percent of the picture it's placed on. */
const placed = (pin: HTMLElement) => {
	const picture = pin.offsetParent as HTMLElement
	const style = getComputedStyle(pin)
	return { left: (Number.parseFloat(style.left) / picture.clientWidth) * 100, top: (Number.parseFloat(style.top) / picture.clientHeight) * 100 }
}

it("pins a note where the picture is clicked, and one placed by keyboard", async () => {
	const m = mount(DesignReview, {}, { width: 1100 })
	mounted.push(m)
	const picture = await find<HTMLElement>(m.root, "[role=group]")
	await until(() => (picture.querySelector("img")?.getBoundingClientRect().height ?? 0) > 0, "the picture loads")
	expect(m.root.textContent).toContain("3 open notes")
	const box = picture.getBoundingClientRect()
	await userEvent.click(picture, { position: { x: Math.round(box.width * 0.75), y: Math.round(box.height * 0.25) } })
	const text = await find<HTMLTextAreaElement>(m.root, "form textarea")
	await until(() => document.activeElement === text, "the note's box takes focus")
	await userEvent.type(text, "Move the cart up here")
	await userEvent.click([...m.root.querySelectorAll("button")].find((b) => b.textContent === "Add note")!)
	await until(() => m.root.textContent?.includes("4 open notes") === true, "the note is added")
	const pin = [...picture.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.getAttribute("aria-label")?.startsWith("Note 5") === true)!
	expect(placed(pin).left).toBeCloseTo(75, 0)

	await userEvent.click([...m.root.querySelectorAll("button")].find((b) => b.textContent === "Add a note")!)
	const draft = await find<HTMLButtonElement>(picture, "button[aria-label^='New note 6']")
	await until(() => document.activeElement === draft, "the new pin takes focus")
	await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowUp}")
	await until(() => Math.round(placed(draft).left) === 54 && Math.round(placed(draft).top) === 48, "arrows move it")
	await userEvent.keyboard("{Enter}")
	await until(() => document.activeElement?.tagName === "TEXTAREA", "Enter opens its box")
	await userEvent.keyboard("{Escape}")
	await until(() => picture.querySelector("button[aria-label^='New note']") === null, "Escape drops it")

	await userEvent.click(m.root.querySelector<HTMLButtonElement>("button[aria-label='Resolve note 1']")!)
	await until(() => m.root.textContent?.includes("3 open notes") === true && m.root.textContent.includes("Show resolved (2)"), "resolve puts it away")
})
