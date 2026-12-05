import { describe, expect, it } from "vitest"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { ImageAnnotator } from "../src/ImageAnnotator.ts"
import { cellKey, pivot, PivotTable } from "../src/PivotTable.ts"
import { axisTicks, formatDuration, TraceView, traceSummary, type Span } from "../src/TraceView.ts"
import { ssr, textOf } from "./kit-harness.ts"

const page = (view: (h: Html.H<never>) => unknown) =>
	Html.component({ name: "Page", model: Schema.Struct({}), message: Schema.Never }).make({ init: () => ({}), update: ($) => $.model, view: (h) => view(h as never) as never })

describe("trace view", () => {
	const spans: ReadonlyArray<Span> = [
		{ id: "a", parent: null, name: "run", kind: "agent", start: 0, duration: 1000 },
		{ id: "b", parent: "a", name: "call", kind: "llm", start: 10, duration: 400, tokens: { input: 100, output: 20 } },
		{ id: "c", parent: "a", name: "tool", kind: "tool", start: 420, duration: 600 },
		{ id: "d", parent: "c", name: "query", kind: "db", start: 430, duration: 500, status: "error", error: "timeout" },
	]

	it("writes durations as short as reads clearly", () => {
		expect(formatDuration(0.25, "en")).toBe("0.25 ms")
		expect(formatDuration(840, "en")).toBe("840 ms")
		expect(formatDuration(1240, "en")).toBe("1.24 s")
		expect(formatDuration(42_500, "en")).toBe("42.5 s")
		expect(formatDuration(125_000, "en")).toBe("2m 05s")
	})

	it("puts axis lines on round steps", () => {
		expect(axisTicks(7420)).toEqual([0, 1000, 2000, 3000, 4000, 5000, 6000, 7000])
		expect(axisTicks(1840)).toEqual([0, 500, 1000, 1500])
		expect(axisTicks(0)).toEqual([0])
	})

	it("finds the end, the tokens, and every step above a failure", () => {
		const s = traceSummary(spans)
		expect(s.end).toBe(1020)
		expect(s.tokens).toBe(120)
		expect(s.errors).toBe(1)
		expect([...s.failing].sort()).toEqual(["a", "c", "d"])
	})

	it("draws a tree of steps with their kind and length read aloud", async () => {
		const html = await ssr(page((h) => TraceView(h, { props: { label: "Run", spans, locale: "en" } })), {})
		expect(html).toContain("role=\"tree\"")
		expect(html.match(/role="treeitem"/g)?.length).toBe(4)
		expect(textOf(html)).toMatch(/query\s*, Database, 500 ms, starts at 430 ms, failed/)
		expect(textOf(html)).toContain("4 steps")
		expect(textOf(html)).toContain("1 error")
	})
})

describe("pivot table", () => {
	const records = [
		{ region: "EU", quarter: "Q2", amount: 10 },
		{ region: "EU", quarter: "Q1", amount: 20 },
		{ region: "US", quarter: "Q1", amount: 5 },
		{ region: "US", quarter: "Q1", amount: 15 },
		{ region: null, quarter: "Q2", amount: 1 },
		{ region: "US", quarter: "Q2", amount: "n/a" },
	]
	const region = { key: "region", label: "Region" }
	const quarter = { key: "quarter", label: "Quarter", order: ["Q1", "Q2"] }
	const amount = { key: "amount", label: "Amount", measure: true }

	it("sums each cell and every total, skipping values that aren't numbers", () => {
		const p = pivot(records, { rows: region, columns: quarter, value: amount, aggregate: "sum" })
		expect(p.rowKeys).toEqual(["(none)", "EU", "US"])
		expect(p.columnKeys).toEqual(["Q1", "Q2"])
		expect(p.cells.get(cellKey("US", "Q1"))).toBe(20)
		expect(p.cells.has(cellKey("US", "Q2"))).toBe(false)
		expect(p.rowTotals.get("EU")).toBe(30)
		expect(p.columnTotals.get("Q2")).toBe(11)
		expect(p.total).toBe(51)
	})

	it("averages and counts", () => {
		expect(pivot(records, { rows: region, columns: null, value: amount, aggregate: "average" }).rowTotals.get("US")).toBe(10)
		const counted = pivot(records, { rows: region, columns: quarter, value: null, aggregate: "count" })
		expect(counted.cells.get(cellKey("US", "Q2"))).toBe(1)
		expect(counted.total).toBe(6)
	})

	it("leaves missing values out of sums and averages", () => {
		const gaps = [
			{ region: "EU", amount: 100 },
			{ region: "EU", amount: null },
			{ region: "EU", amount: "" },
			{ region: "EU", amount: " " },
		]
		expect(pivot(gaps, { rows: region, columns: null, value: amount, aggregate: "average" }).rowTotals.get("EU")).toBe(100)
		expect(pivot(gaps, { rows: region, columns: null, value: amount, aggregate: "sum" }).total).toBe(100)
	})

	it("draws row and column headers with a total row", async () => {
		const html = await ssr(page((h) => PivotTable(h, { props: { label: "Sales", records, fields: [region, quarter, amount], rows: "region", columns: "quarter", value: "amount", locale: "en" } })), {})
		expect(html.match(/scope="row"/g)?.length).toBe(4)
		expect(html).toContain("<tfoot")
		expect(textOf(html)).toContain("Sales: Amount by region and quarter")
	})
})

describe("image annotator", () => {
	it("numbers the notes, places them, and hides the resolved", async () => {
		const html = await ssr(page((h) => ImageAnnotator(h, { props: { label: "Screen", src: "data:,", alt: "A screen", notes: [
			{ id: "a", x: 0.25, y: 0.5, text: "Bigger", author: "Ada" },
			{ id: "b", x: 0.75, y: 0.1, text: "Done", resolved: true },
		] } })), {})
		const text = textOf(html)
		expect(text).toContain("1 open note")
		expect(text).toContain("Show resolved (1)")
		expect(html).toContain("aria-label=\"Note 1 from Ada: Bigger\"")
		expect(html).not.toContain("Note 2")
		expect(html).toMatch(/left:\s*25(\.00)?%/)
	})
})
