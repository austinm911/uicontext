import { Layer } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { CrmTemplate } from "../../../src/templates/crm/App.ts"
import { CrmRoute } from "../../../src/templates/crm/routes.ts"
import { DashboardTemplate } from "../../../src/templates/saas-dashboard/App.ts"
import { DashboardRoute } from "../../../src/templates/saas-dashboard/routes.ts"
import { SampleLatency } from "../../../src/templates/shared/sample.ts"
import { mount, until } from "../harness.ts"

// Two templates on their worst-case data at 320px, the data a preview's Worst case switch loads:
// no row is wider than itself, nothing runs past the app's edge, and the page's name in the
// breadcrumb keeps room to be read.

let dispose = async () => {}
afterEach(() => dispose())

const WIDTH = 320

/** Rows and links whose content is wider than they are, and boxes past the app's edge. */
const overflows = (root: HTMLElement): ReadonlyArray<string> => {
	const found: Array<string> = []
	const edge = root.getBoundingClientRect()
	const describe = (e: Element) => `${e.tagName.toLowerCase()} “${(e.textContent ?? "").trim().replace(/\s+/gu, " ").slice(0, 50)}”`
	const scrolls = (e: Element) => /auto|scroll/u.test(getComputedStyle(e).overflowX)
	const insideScroller = (e: Element) => {
		for (let at = e.parentElement; at !== null && at !== root; at = at.parentElement) if (scrolls(at)) return true
		return false
	}
	for (const row of root.querySelectorAll<HTMLElement>("li, tr, [role=row], a[href], button")) {
		const style = getComputedStyle(row)
		if (row.clientWidth === 0 || scrolls(row) || style.textOverflow === "ellipsis") continue
		if (row.scrollWidth > row.clientWidth + 1 && !insideScroller(row)) found.push(`wider than itself (${row.scrollWidth} > ${row.clientWidth}): ${describe(row)}`)
	}
	for (const element of root.querySelectorAll<HTMLElement>("*")) {
		const box = element.getBoundingClientRect()
		if (box.width === 0 || box.height === 0 || insideScroller(element)) continue
		if (element.closest("[popover]:not(:popover-open), dialog:not([open]), [aria-live]") !== null) continue
		if (box.right > edge.right + 1 || box.left < edge.left - 1) found.push(`past the edge: ${describe(element)}`)
	}
	const current = root.querySelector<HTMLElement>('nav[aria-label="Breadcrumb"] [aria-current="page"]')
	if (current !== null && current.getBoundingClientRect().width < 24) found.push(`page name squeezed to ${Math.round(current.getBoundingClientRect().width)}px`)
	return [...new Set(found)]
}

const settle = async (root: HTMLElement, ready: string) => {
	await until(() => (root.textContent ?? "").includes(ready), `“${ready}” shows`)
	await new Promise((resolve) => setTimeout(resolve, 300))
}

describe("worst case at 320px", () => {
	for (const [name, route, ready, width] of [
		["pipeline", CrmRoute.Pipeline(), "Weighted forecast", WIDTH],
		["people", CrmRoute.People(), "rows", WIDTH],
		// the site's preview frame on a 320px phone
		["people, framed", CrmRoute.People(), "rows", 288],
		["tasks", CrmRoute.Tasks(), "Next 7 days", WIDTH],
	] as const) {
		it(`crm ${name} holds`, async () => {
			const mounted = mount(CrmTemplate, { route, fixture: "worst" }, { width, height: 800, layer: Layer.succeed(SampleLatency, 0) })
			dispose = mounted.dispose
			await settle(mounted.root, ready)
			expect(overflows(mounted.root)).toEqual([])
		})
	}

	for (const [name, route, ready] of [
		["overview", DashboardRoute.Overview(), "Revenue"],
		["customers", DashboardRoute.Customers(), "Customers"],
	] as const) {
		it(`saas dashboard ${name} holds`, async () => {
			const mounted = mount(DashboardTemplate, { route, fixture: "worst" }, { width: WIDTH, height: 800, layer: Layer.succeed(SampleLatency, 0) })
			dispose = mounted.dispose
			await settle(mounted.root, ready)
			expect(overflows(mounted.root)).toEqual([])
		})
	}
})
