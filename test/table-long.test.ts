import { Html, HtmlServer } from "effect/ui/html"
import { Effect, Schema } from "effect"
import { describe, expect, it } from "vitest"
import { Table } from "../src/Table.ts"

// Past 200 rows a table draws only the rows in view, and says how many there are.

const render = (n: number) => {
	const rows = Array.from({ length: n }, (_, i) => ({ id: `r${i}`, name: `Account ${i}.` }))
	const Page = Html.component({ name: "TablePage", model: Schema.Struct({}), message: Schema.Never }).make({
		init: () => ({}),
		update: ($) => $.model,
		view: (h) => Table(h, { label: "Accounts", rows, rowKey: (row) => row.id, columns: [{ key: "name", heading: "Name", rowHeader: true, cell: (row) => row.name }], empty: "No accounts" }),
	})
	return Effect.runPromise(HtmlServer.renderToHtml(Page, {})).then(({ html }) => html)
}

describe("table", () => {
	it("draws every row of a short table", async () => {
		const html = await render(150)
		expect(html).toContain("Account 149.")
		expect(html).not.toContain("aria-rowcount")
	})

	it("draws the first rows of a long one, counting them all", async () => {
		const html = await render(5000)
		expect(html).toContain("Account 0.")
		expect(html).not.toContain("Account 100.")
		expect(html).toContain('aria-rowcount="5001"')
		expect(html).toContain('aria-rowindex="2"')
	})
})
