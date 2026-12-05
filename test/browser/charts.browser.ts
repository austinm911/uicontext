import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { afterEach, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { Chart } from "../../src/charts/Chart.ts"
import { ChartX } from "../../src/charts/Data.ts"
import { Funnel } from "../../src/charts/Funnel.ts"
import { Heatmap } from "../../src/charts/Heatmap.ts"
import { PieChart } from "../../src/charts/PieChart.ts"
import { Stat } from "../../src/charts/Stat.ts"
import { gapsAndOnePoint, hugeAndNegative, longCategories, nothing, worstSlices, zeros } from "../../www/src/examples/_shared/chart-worst-case.ts"
import { customersByPlan, deployDays, tenThousand, ticketsByStatus } from "../../www/src/examples/_shared/metrics.ts"
import { find, mount, until } from "./harness.ts"

// Charts read by real input: the pointer over the plot, the arrow keys through points with each one
// announced, the legend hiding a series, the table view, and 10,000 points. Then every chart with
// the worst data at 320px.

const mounted: Array<{ dispose: () => Promise<void> }> = []
afterEach(async () => {
	for (const m of mounted.splice(0)) await m.dispose()
})

const Message = UiSchema.TaggedEnum({
	HighlightedTickets: { x: Schema.NullOr(ChartX) },
	SelectedTickets: { x: ChartX },
	ToggledTickets: { id: Schema.String, hidden: Schema.Boolean },
})

const Host = Html.component({
	name: "TicketsHost",
	model: Schema.Struct({ log: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ log: [] }),
	update: {
		HighlightedTickets: ($, { x }) => $.evolve({ log: (l) => [...l, `highlighted ${x ?? "none"}`] }),
		SelectedTickets: ($, { x }) => $.evolve({ log: (l) => [...l, `selected ${x}`] }),
		ToggledTickets: ($, { id, hidden }) => $.evolve({ log: (l) => [...l, `toggled ${id} ${hidden}`] }),
	},
	view: (h, model) =>
		h.div.children(
			Chart(h, {
				props: { type: "bar", label: "Tickets by status", series: ticketsByStatus },
				onEmit: {
					Highlighted: ({ x }) => Message.HighlightedTickets({ x }),
					RequestedSelect: ({ x }) => Message.SelectedTickets({ x }),
					RequestedToggle: ({ id, hidden }) => Message.ToggledTickets({ id, hidden }),
					RequestedRetry: () => undefined,
				},
			}),
			h.output.attr("data-log", "").children(model.log.join("\n")),
		),
})

const barGroups = (plot: Element) => [...plot.querySelectorAll<SVGGElement>("svg > g")].filter((g) => g.querySelector(":scope > path") !== null)
const logOf = (root: HTMLElement) => root.querySelector("[data-log]")?.textContent ?? ""
const liveOf = (root: HTMLElement) => root.querySelector("[aria-live=polite]")?.textContent ?? ""
const tipOf = (root: HTMLElement) => root.querySelector("[role=application] [aria-hidden=true] > div")?.textContent ?? ""

it("reads a bar by pointer, steps through days by keyboard, and selects with Enter", async () => {
	const m = mount(Host, {}, { width: 720 })
	mounted.push(m)
	const plot = await find(m.root, "[role=application]")
	await find(plot, "svg path")
	// the measured width replaces the fallback
	await until(() => plot.querySelector("svg")?.getAttribute("width") !== "100%", "the plot is measured")

	// hover Friday's tallest bar: the tooltip reads Friday and every status
	// one group of bars per status, in series order
	const groups = barGroups(plot)
	expect(groups).toHaveLength(3)
	const target = groups[2]?.querySelectorAll("path")[4]
	if (target === undefined) throw new Error("No bar for Friday.")
	await userEvent.hover(target)
	await until(() => tipOf(m.root).startsWith("Fri"), "the tooltip reads Friday")
	expect(tipOf(m.root)).toContain("55Open")
	expect(tipOf(m.root)).toContain("70Solved")
	expect(logOf(m.root)).toContain("highlighted Fri")

	// the keyboard: End reads Sunday, Left reads Saturday, each announced
	await userEvent.unhover(target)
	plot.focus()
	await userEvent.keyboard("{End}")
	await until(() => liveOf(m.root).startsWith("Sun:"), "Sunday is announced")
	expect(liveOf(m.root)).toBe("Sun: Open 9, Pending 6, Solved 11. 7 of 7.")
	await userEvent.keyboard("{ArrowLeft}")
	await until(() => liveOf(m.root).startsWith("Sat:"), "Saturday is announced")
	await userEvent.keyboard("{Enter}")
	await until(() => logOf(m.root).includes("selected Sat"), "Enter selects Saturday")
	await userEvent.keyboard("{Escape}")
	await until(() => tipOf(m.root) === "", "Escape stops reading")
})

it("hides a series from the legend, keeps the others' colors, and shows the table", async () => {
	const m = mount(Host, {}, { width: 720 })
	mounted.push(m)
	const plot = await find(m.root, "[role=application]")
	await find(plot, "svg path")
	const colorOf = (index: number) => getComputedStyle(barGroups(plot)[index]?.querySelector("path") as Element).fill
	const pendingBefore = colorOf(1)
	const open = [...m.root.querySelectorAll<HTMLButtonElement>("ul button")].find((b) => b.textContent === "Open")
	if (open === undefined) throw new Error("No legend entry for Open.")
	expect(open.getAttribute("aria-pressed")).toBe("true")
	await userEvent.click(open)
	await until(() => open.getAttribute("aria-pressed") === "false", "Open is hidden")
	expect(logOf(m.root)).toContain("toggled open true")
	// Pending is now the first group drawn and keeps its own color
	expect(colorOf(0)).toBe(pendingBefore)
	expect(m.root.querySelector("table thead")?.textContent).not.toContain("Open")

	await userEvent.click(open)
	await until(() => open.getAttribute("aria-pressed") === "true", "Open is back")

	const toggle = [...m.root.querySelectorAll("button")].find((b) => b.textContent === "View as table")
	if (toggle === undefined) throw new Error("No table toggle.")
	await userEvent.click(toggle)
	await until(() => m.root.querySelector("[role=region] table") !== null, "the table shows")
	expect(m.root.querySelectorAll("[role=region] tbody tr")).toHaveLength(7)
	expect(m.root.querySelector("[role=region] tbody tr")?.textContent).toBe("Mon421861")
	expect(m.root.querySelector("[role=application]")).toBeNull()
})

const LineHost = Html.component({ name: "TenThousandHost", model: Schema.Null, message: Schema.Never }).make({
	init: () => null,
	update: {},
	view: (h) =>
		Chart(h, {
			props: { type: "line", label: "Host metrics", series: tenThousand(), x: { kind: "time" }, format: { style: "unit", unit: "percent" } },
			onEmit: { Highlighted: () => undefined, RequestedSelect: () => undefined, RequestedToggle: () => undefined, RequestedRetry: () => undefined },
		}),
})

it("draws 10,000 points per line from a few per pixel, and still reads every one", async () => {
	const m = mount(LineHost, {}, { width: 800 })
	mounted.push(m)
	const plot = await find(m.root, "[role=application]")
	await until(() => plot.querySelector("svg")?.getAttribute("width") === "800", "the plot is measured")
	const lengths = [...plot.querySelectorAll("path")].map((p) => (p.getAttribute("d") ?? "").split(/[ML]/u).length)
	// at most four points per pixel column, far fewer than 10,000
	for (const points of lengths) expect(points).toBeLessThan(800 * 4)
	plot.focus()
	await userEvent.keyboard("{End}")
	await until(() => liveOf(m.root).endsWith("10000 of 10000."), "the last point is announced")
	await userEvent.keyboard("{ArrowLeft}")
	await until(() => liveOf(m.root).endsWith("9999 of 10000."), "every point is reachable")
	await userEvent.hover(plot)
	await until(() => tipOf(m.root).includes("CPU"), "hovering reads the nearest point")
})

const PieHost = Html.component({ name: "PlansHost", model: Schema.Null, message: Schema.Never }).make({
	init: () => null,
	update: {},
	view: (h) =>
		PieChart(h, {
			props: { label: "Customers by plan", data: customersByPlan, center: "customers" },
			onEmit: { Highlighted: () => undefined, RequestedSelect: () => undefined, RequestedToggle: () => undefined, RequestedRetry: () => undefined },
		}),
})

it("reads donut slices by keyboard and recounts when one is hidden", async () => {
	const m = mount(PieHost, {}, { width: 480 })
	mounted.push(m)
	const donut = await find(m.root, "[role=application]")
	donut.focus()
	await userEvent.keyboard("{ArrowRight}")
	await until(() => liveOf(m.root).startsWith("Free:"), "the first slice is announced")
	expect(liveOf(m.root)).toBe("Free: 8,412, 66% of 12,652.")
	await userEvent.keyboard("{Escape}")
	const free = [...m.root.querySelectorAll<HTMLButtonElement>("ul button")].find((b) => b.textContent?.startsWith("Free"))
	if (free === undefined) throw new Error("No legend entry for Free.")
	await userEvent.click(free)
	await until(() => donut.textContent?.includes("4,240") === true, "the total drops Free")
})

const HeatHost = Html.component({ name: "DeploysHost", model: Schema.Null, message: Schema.Never }).make({
	init: () => null,
	update: {},
	view: (h) =>
		Heatmap(h, {
			props: { label: "Deploys", days: deployDays, end: "2026-11-30", noun: { one: "deploy", other: "deploys" } },
			onEmit: { Highlighted: () => undefined, RequestedSelect: () => undefined, RequestedRetry: () => undefined },
		}),
})

it("steps through heatmap days by week and by day", async () => {
	const m = mount(HeatHost, {}, { width: 900 })
	mounted.push(m)
	const grid = await find(m.root, "[role=application]")
	await until(() => grid.querySelectorAll("rect").length > 300, "the days are drawn")
	grid.focus()
	await until(() => document.activeElement === grid, "the calendar has focus")
	await userEvent.keyboard("{End}")
	await until(() => liveOf(m.root).startsWith("Mon, Nov 30, 2026"), "the last day is announced")
	await userEvent.keyboard("{ArrowLeft}")
	await until(() => liveOf(m.root).startsWith("Mon, Nov 23, 2026"), "a week back")
	await userEvent.keyboard("{ArrowUp}")
	await until(() => liveOf(m.root).startsWith("Sun, Nov 22, 2026"), "a day back")
	expect(liveOf(m.root)).toMatch(/: \d+ deploys?\.$/u)
	const cell = grid.querySelectorAll("rect")[10]
	if (cell === undefined) throw new Error("No cells.")
	await userEvent.hover(cell)
	await until(() => tipOf(m.root).includes("deploy"), "hovering a day reads it")
})

const ev = { Highlighted: () => undefined, RequestedSelect: () => undefined, RequestedToggle: () => undefined, RequestedRetry: () => undefined }
const Worst = Html.component({ name: "WorstCharts", model: Schema.Null, message: Schema.Never }).make({
	init: () => null,
	update: {},
	view: (h) =>
		h.div.attrs({ style: "display:grid;gap:24px" }).children(
			Chart(h, { key: "a", props: { type: "bar", label: "Long names", series: longCategories }, onEmit: ev }),
			Chart(h, { key: "b", props: { type: "bar", horizontal: true, label: "Long names sideways", series: longCategories }, onEmit: ev }),
			Chart(h, { key: "c", props: { type: "bar", label: "Huge and negative", series: hugeAndNegative, format: { style: "currency", currency: "USD" } }, onEmit: ev }),
			Chart(h, { key: "d", props: { type: "area", label: "Zeros", series: zeros }, onEmit: ev }),
			Chart(h, { key: "e", props: { type: "line", label: "Gaps", series: gapsAndOnePoint, x: { kind: "time" } }, onEmit: ev }),
			Chart(h, { key: "f", props: { type: "line", label: "Nothing", series: nothing }, onEmit: ev }),
			PieChart(h, { props: { label: "Worst slices", data: worstSlices }, onEmit: ev }),
			Funnel(h, { label: "Worst funnel", steps: [{ id: "a", label: "Customers on the legacy annual enterprise agreement", value: 0 }, { id: "b", label: "J", value: 5 }] }),
			Stat(h, { label: "Customers on the legacy annual enterprise agreement across regions", value: -48_213_904_117, format: { style: "currency", currency: "USD" }, change: { value: -12.5, period: "vs the same quarter last year" }, trend: [0, 0, 0] }),
		),
})

it("holds up with the worst data at 320px, in light and dark", async () => {
	for (const scheme of ["light", "dark"] as const) {
		const m = mount(Worst, {}, { width: 320, height: 4000 })
		mounted.push(m)
		m.root.style.setProperty("color-scheme", scheme)
		await find(m.root, "svg path")
		await until(() => m.root.querySelector("svg")?.getAttribute("width") !== "100%", "the charts are measured")
		const edge = m.root.getBoundingClientRect()
		const past = [...m.root.querySelectorAll<HTMLElement>("*")].filter((e) => {
			const box = e.getBoundingClientRect()
			return box.width > 0 && e.closest("[style*='clip-path'], table") === null && getComputedStyle(e).clipPath === "none" && (box.right > edge.right + 2 || box.left < edge.left - 2)
		})
		expect(past.map((e) => `${e.tagName} ${e.textContent?.slice(0, 30)}`)).toEqual([])
		expect(m.root.innerText).not.toMatch(/NaN|undefined|Infinity|\[object/u)
		expect(m.root.textContent).toContain("No data for this period.")
		// a value of zero on a labelled bar still says so
		expect([...m.root.querySelectorAll("svg text")].some((t) => t.textContent === "0")).toBe(true)
		await m.dispose()
		mounted.pop()
	}
})

const StatCards = Html.component({ name: "StatCards", model: Schema.Null, message: Schema.Never }).make({
	init: () => null,
	update: {},
	view: (h) =>
		h.div.attrs({ style: "display:grid;grid-template-columns:200px 200px 420px;gap:12px" }).children(
			Stat(h, { label: "Visitors", value: 140_600, change: { value: -0.006, period: "vs previous period" }, trend: [3, 5, 4, 6, 5, 7] }),
			Stat(h, { label: "Conversion", value: 0.0299, format: { style: "percent", digits: 2 }, change: { value: -0.0007, period: "vs previous period", as: "absolute" }, trend: [0.03, 0.028, 0.031] }),
			Stat(h, { label: "Revenue", value: 87_000, format: { style: "currency", currency: "USD" }, change: { value: 0.08, period: "vs previous period" }, trend: [1, 2, 3, 2, 4] }),
		),
})

it("keeps a narrow card's trend under its value, and its change on lines like its neighbours'", async () => {
	const m = mount(StatCards, {}, { width: 860, height: 300 })
	mounted.push(m)
	await find(m.root, "svg path")
	const cards = [...m.root.firstElementChild!.children] as Array<HTMLElement>
	const parts = (card: HTMLElement) => {
		const lines = card.querySelectorAll(":scope > p, :scope > div > p")
		const foot = card.querySelector(":scope > p:last-of-type")!.children
		return {
			value: lines[1]!.getBoundingClientRect(),
			spark: card.querySelector("svg")!.getBoundingClientRect(),
			change: (foot[0] as HTMLElement).getBoundingClientRect(),
			period: (foot[1] as HTMLElement).getBoundingClientRect(),
		}
	}
	const [narrow, conversion, wide] = cards.map(parts) as [ReturnType<typeof parts>, ReturnType<typeof parts>, ReturnType<typeof parts>]
	// narrow: the trend shows, below the value, and the change sits over its period, as in every narrow card
	expect(narrow.spark.width).toBeGreaterThan(80)
	expect(narrow.spark.top).toBeGreaterThanOrEqual(narrow.value.bottom - 1)
	expect(narrow.period.top).toBeGreaterThan(narrow.change.top)
	expect(Math.abs((conversion.period.top - conversion.change.top) - (narrow.period.top - narrow.change.top))).toBeLessThan(2)
	// wide: the trend beside the value, the change and its period on one line
	expect(wide.spark.left).toBeGreaterThan(wide.value.right - 1)
	expect(Math.abs(wide.period.top - wide.change.top)).toBeLessThan(4)
	await m.dispose()
	mounted.pop()
})
