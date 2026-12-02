import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { Outcome } from "../../src/domain/Outcome.ts"
import { Item, Value } from "../../src/kit/Property.ts"
import { Table } from "../../src/kit/Table.ts"
import { find, mount, until } from "./harness.ts"

// A pretend app that accepts every edit, so a range's paste, fill and undo show in the cells.

const deals: ReadonlyArray<Item> = [
	{ id: "d1", title: "Northwind renewal", values: { amount: 1200 } },
	{ id: "d2", title: "Halcyon pilot", values: { amount: 800 } },
	{ id: "d3", title: "Bluebird expansion", values: { amount: 450 } },
]

const HostMessage = UiSchema.TaggedEnum({
	Edited: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
})
const Host = Html.component({
	name: "RangeHost",
	model: Schema.Struct({ records: Schema.Array(Item), outcomes: Schema.Array(Outcome) }),
	message: HostMessage,
}).make({
	init: () => ({ records: deals, outcomes: [] }),
	update: {
		Edited: ($, { request, item, key, value }) =>
			$.evolve({
				records: (records) => records.map((r) => (r.id === item ? { ...r, values: { ...r.values, [key]: value } } : r)),
				outcomes: (o) => [...o, { _tag: "Accepted", request }],
			}),
	},
	view: (h, model) =>
		h.div.children(
			Table(h, {
				props: {
					label: "Deals",
					records: model.records,
					fields: [{ key: "amount", label: "Amount", kind: "number" }],
					outcomes: model.outcomes,
				},
				onEmit: {
					RequestedEdit: (edit) => HostMessage.Edited(edit),
					RequestedOpen: () => undefined,
					RequestedAction: () => undefined,
					RequestedCreate: () => undefined,
					RequestedView: () => undefined,
					RequestedReorder: () => undefined,
					RequestedCellAction: () => undefined,
					RequestedAddColumn: () => undefined,
					RequestedColumnAction: () => undefined,
					Selected: () => undefined,
				},
			}),
		),
})

let dispose = async () => {}
afterEach(() => dispose())

const amounts = (root: HTMLElement) =>
	[...root.querySelectorAll('tbody td[aria-colindex="3"]')].map((td) => td.textContent?.trim())

describe("Data Grid ranges in the browser", () => {
	it("stretches a range with Shift+Arrow, fills it from one pasted value, and undoes it", async () => {
		const mounted = mount(Host, {}, { width: 700 })
		dispose = mounted.dispose
		const grid = await find(mounted.root, 'table[role="grid"]')
		const first = await find(grid, 'tbody tr:nth-child(1) td[aria-colindex="3"]')
		first.focus()
		await userEvent.keyboard("{Shift>}{ArrowDown}{ArrowDown}{/Shift}")
		await until(() => mounted.root.textContent?.includes("3 cells") === true, "the footer counts the range")
		expect(mounted.root.textContent).toContain("Sum 2,450")
		const paste = new ClipboardEvent("paste", { clipboardData: new DataTransfer(), bubbles: true, cancelable: true })
		paste.clipboardData!.setData("text/plain", "500")
		document.activeElement!.dispatchEvent(paste)
		await until(() => amounts(mounted.root).every((a) => a === "500"), "one value fills the range")
		await userEvent.keyboard("{Control>}z{/Control}")
		await until(() => amounts(mounted.root).join(",") === "1,200,800,450", "undo puts the old values back")
		await userEvent.keyboard("{Escape}")
		expect(mounted.root.textContent).not.toContain("3 cells")
	})
})
