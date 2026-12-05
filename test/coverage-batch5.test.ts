import { describe, expect, it } from "vitest"
import { bandOf, gaugeShare } from "../src/charts/Gauge.ts"
import { radiusFor, scatterOrder } from "../src/charts/Scatter.ts"
import { squarify } from "../src/charts/Treemap.ts"
import { signaturePath } from "../src/SignaturePad.ts"
import { columnsFor } from "../src/VirtualCardGrid.ts"
import { ServiceHealth } from "../www/src/examples/gauge/demo.ts"
import { AccountsBySize } from "../www/src/examples/scatter-chart/demo.ts"
import { SignContract } from "../www/src/examples/signature-pad/demo.ts"
import { Inbox } from "../www/src/examples/swipe-list/demo.ts"
import { CloudSpend } from "../www/src/examples/treemap/demo.ts"
import { PhotoLibrary } from "../www/src/examples/virtual-card-grid/demo.ts"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { ssr, textOf } from "./kit-harness.ts"

const page = (view: (h: Html.H<never>) => unknown) =>
	Html.component({ name: "Page", model: Schema.Struct({}), message: Schema.Never }).make({ init: () => ({}), update: ($) => $.model, view: (h) => view(h as never) as never })

describe("treemap", () => {
	const items = [6, 6, 4, 3, 2, 2, 1].map((value, i) => ({ id: String(i), label: String(i), value }))

	it("gives every part a tile whose area is its share", () => {
		const tiles = squarify(items, 1.5)
		expect(tiles).toHaveLength(7)
		const total = 24
		for (const t of tiles) expect(t.w * t.h).toBeCloseTo(t.item.value / total, 6)
		// they fill the box without spilling out
		expect(tiles.reduce((a, t) => a + t.w * t.h, 0)).toBeCloseTo(1, 6)
		for (const t of tiles) expect(t.x + t.w).toBeLessThanOrEqual(1 + 1e-9)
	})

	it("keeps tiles near square, and skips empty parts", () => {
		const tiles = squarify([...items, { id: "z", label: "z", value: 0 }], 1.5)
		expect(tiles.map((t) => t.item.id)).not.toContain("z")
		for (const t of tiles) expect(Math.max(t.w * 1.5 / t.h, t.h / (t.w * 1.5))).toBeLessThan(4)
	})

	it("names each tile with its value and share", async () => {
		const html = await ssr(CloudSpend, {})
		expect(html).toContain('aria-label="Instances, Compute: $18,420.00, 29.8%"')
		expect(textOf(html)).toContain("Total $61,800.00")
		expect(html).toMatch(/style="[^"]*--w:[0-9.]+%/)
	})
})

describe("gauge", () => {
	const bands = [{ upTo: 200, tone: "good" as const, label: "OK" }, { upTo: 400, tone: "danger" as const, label: "Slow" }]

	it("places a value between its ends and finds its band", () => {
		expect(gaugeShare(150, 100, 300)).toBe(0.25)
		expect(gaugeShare(500, 0, 400)).toBe(1)
		expect(bandOf(bands, 200)?.label).toBe("OK")
		expect(bandOf(bands, 201)?.label).toBe("Slow")
		expect(bandOf(bands, 999)?.label).toBe("Slow")
	})

	it("is a meter read in words", async () => {
		const html = await ssr(page((h) => ServiceHealth(h)), {})
		expect(html).toContain('aria-valuetext="182 ms of 0 ms to 400 ms, Within budget; target 250 ms"')
		expect(html.match(/role="meter"/g)).toHaveLength(3)
	})
})

describe("scatter chart", () => {
	it("reads dots left to right and leaves out hidden groups", () => {
		const series = [
			{ id: "a", label: "A", points: [{ id: "1", label: "one", x: 5, y: 1 }, { id: "2", label: "two", x: 1, y: 9 }] },
			{ id: "b", label: "B", points: [{ id: "3", label: "three", x: 3, y: 2 }] },
		]
		expect(scatterOrder(series, []).map((p) => p.point.id)).toEqual(["2", "3", "1"])
		expect(scatterOrder(series, ["a"]).map((p) => p.point.id)).toEqual(["3"])
	})

	it("sizes dots by area, from 4 to 20 pixels", () => {
		expect(radiusFor(undefined, 10)).toBe(5)
		expect(radiusFor(10, 10)).toBe(20)
		expect(radiusFor(0, 10)).toBe(4)
		expect(radiusFor(2.5, 10)).toBe(12)
	})

	it("has a legend for its groups and a table of every point", async () => {
		const html = await ssr(page((h) => AccountsBySize(h)), {})
		expect(html).toContain('aria-roledescription="scatter chart"')
		expect(html).toContain("18 points")
		expect(textOf(html)).toContain("Enterprise")
		expect(html.match(/<tr/g)?.length).toBe(19)
	})
})

describe("signature pad", () => {
	it("draws strokes as one path, a dot for a tap", () => {
		expect(signaturePath([])).toBe("")
		expect(signaturePath([[[10, 20]]])).toBe("M10 20l0.1 0")
		expect(signaturePath([[[0, 0], [10, 10], [20, 0]]])).toBe("M0 0Q10 10 15 5L20 0")
	})

	it("starts unsigned, with draw and type", async () => {
		const html = await ssr(SignContract, {})
		expect(html).toContain('aria-label="Your signature: not signed"')
		expect(html).toMatch(/aria-pressed="true"[^>]*>Draw/)
	})
})

describe("swipe list", () => {
	it("gives each row its actions as buttons", async () => {
		const html = await ssr(Inbox, {})
		expect(html).toContain('aria-label="Archive: Priya Raman"')
		expect(html).toContain('aria-label="Read: Priya Raman"')
		expect(textOf(html)).toContain("Unread: Priya Raman")
	})
})

describe("virtual card grid", () => {
	it("fits as many columns as the width allows", () => {
		expect(columnsFor(1000, 200, 12)).toBe(4)
		expect(columnsFor(100, 200, 12)).toBe(1)
		expect(columnsFor(212 * 3 - 12, 200, 12)).toBe(3)
	})

	it("draws only the first rows on the server, each card with its place", async () => {
		const html = await ssr(PhotoLibrary, {})
		expect(html).toContain('aria-posinset="1"')
		expect(html).toContain('aria-setsize="4800"')
		expect(html).not.toContain('aria-posinset="4800"')
	})
})
