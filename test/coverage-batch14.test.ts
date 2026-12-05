import { describe, expect, it } from "vitest"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { queryTerms, RetrievalResults } from "../src/RetrievalResults.ts"
import { clashes, dayCover, freshId, ShiftPlanner, shiftHours, weekHours } from "../src/ShiftPlanner.ts"
import { addSpan, TextAnnotator, words } from "../src/TextAnnotator.ts"
import { ssr, textOf } from "./kit-harness.ts"

const page = (view: (h: Html.H<never>) => unknown) =>
	Html.component({ name: "Page", model: Schema.Struct({}), message: Schema.Never }).make({ init: () => ({}), update: ($) => $.model, view: (h) => view(h as never) as never })

describe("shift planner", () => {
	const shifts = [
		{ id: "a", person: "p1", day: "d1", start: "22:00", end: "06:00" },
		{ id: "b", person: "p1", day: "d2", start: "09:00", end: "17:30" },
		{ id: "c", person: "p1", day: "d2", start: "17:00", end: "19:00" },
		{ id: "d", person: "p2", day: "d2", start: "09:00", end: "13:00" },
	]

	it("counts hours, running past midnight", () => {
		expect(shiftHours({ start: "22:00", end: "06:00" })).toBe(8)
		expect(shiftHours({ start: "09:00", end: "17:30" })).toBe(8.5)
		expect(weekHours(shifts).get("p1")).toBe(18.5)
	})

	it("gives a new shift an id no other shift uses", () => {
		expect(freshId([{ ...shifts[0]!, id: "s1" }, { ...shifts[0]!, id: "s2" }, { ...shifts[0]!, id: "s4" }], 4)).toEqual({ id: "s5", next: 6 })
		expect(freshId(shifts.slice(0, 2), 3)).toEqual({ id: "s3", next: 4 })
	})

	it("counts people a day and finds overlaps", () => {
		expect(dayCover(shifts).get("d2")).toBe(2)
		expect([...clashes(shifts)].sort()).toEqual(["b", "c"])
	})

	it("draws a grid with a cell for every person and day", async () => {
		const html = await ssr(page((h) => ShiftPlanner(h, { props: { label: "Week", days: ["2026-03-02", "2026-03-03"], people: [{ id: "p1", name: "Ada" }], value: [{ id: "a", person: "p1", day: "2026-03-02", start: "09:00", end: "17:00" }], locale: "en-GB" } })), {})
		expect(html).toContain("role=\"grid\"")
		expect(html.match(/role="gridcell"/g)?.length).toBe(2)
		expect(html).toContain("Ada, Tuesday 3 March, no shift")
		expect(textOf(html)).toContain("8 hours this week")
	})
})

describe("text annotator", () => {
	it("finds words with their offsets", () => {
		expect(words("Hi  team,\nok")).toEqual([{ start: 0, end: 2, text: "Hi" }, { start: 4, end: 9, text: "team," }, { start: 10, end: 12, text: "ok" }])
	})

	it("replaces the spans a new one overlaps", () => {
		const spans = [{ start: 0, end: 5, label: "a" }, { start: 10, end: 15, label: "b" }, { start: 20, end: 25, label: "c" }]
		expect(addSpan(spans, { start: 3, end: 12, label: "x" })).toEqual([{ start: 3, end: 12, label: "x" }, { start: 20, end: 25, label: "c" }])
	})

	it("marks labeled words and reads their label", async () => {
		const html = await ssr(page((h) => TextAnnotator(h, { props: { label: "Note", text: "Call Ada today.", labels: [{ id: "p", name: "Person" }], value: [{ start: 5, end: 8, label: "p" }] } })), {})
		expect(html).toMatch(/<mark[^>]*data-span="5"/)
		expect(textOf(html)).toContain("1 label")
		expect(html.match(/data-w=/g)?.length).toBe(3)
	})
})

describe("retrieval results", () => {
	it("keeps the question's words worth marking", () => {
		expect(queryTerms("Can a customer get a refund on the shipping?")).toEqual(["customer", "get", "refund", "shipping"])
	})

	it("ranks by score, marks the cutoff and the words", async () => {
		const html = await ssr(page((h) => RetrievalResults(h, { props: { label: "Sources", query: "refund shipping", cutoff: 0.5, locale: "en", chunks: [
			{ id: "low", source: "B", text: "Shipping takes days.", score: 0.3 },
			{ id: "high", source: "A", text: "Refunds cover the item.", score: 0.9, used: true },
		] } })), {})
		const text = textOf(html)
		expect(text.indexOf("Refunds cover")).toBeLessThan(text.indexOf("Shipping takes"))
		expect(text).toContain("Below the 0.50 cutoff")
		expect(html.match(/<mark/g)?.length).toBe(2)
		expect(text).toContain("2 passages from 2 sources · 1 used")
	})
})
