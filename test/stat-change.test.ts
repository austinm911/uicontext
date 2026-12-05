import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { describe, expect, it } from "vitest"
import { Stat } from "../src/charts/Stat.ts"
import { ssr, textOf } from "./kit-harness.ts"

// A change too small to show a digit reads as no change, not as an arrow beside "+0%".

const Card = Html.component({
	name: "Card",
	props: Schema.Struct({ change: Schema.Number }),
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ({ model }) => model,
	view: (h) => Stat(h, { label: "Churn", value: 0.028, format: { style: "percent", digits: 1 }, good: "down", locale: "en-US",
		change: { value: h.props.change, period: "vs previous period", as: "absolute" } }),
})

describe("Stat change", () => {
	it("reads a change that rounds to zero as no change", async () => {
		const html = await ssr(Card, { change: 0.00004 })
		expect(textOf(html)).toContain("No change vs previous period")
		expect(html).not.toContain("<svg")
		expect(textOf(html)).not.toContain("+0")
		// the visible change says it in words, not "0.0%"
		expect(textOf(html)).not.toMatch(/\b0(\.0+)?%/u)
	})

	it("still shows a change that rounds to a digit", async () => {
		const html = await ssr(Card, { change: 0.004 })
		expect(textOf(html)).toContain("Up")
		expect(html).toContain("<svg")
	})
})
