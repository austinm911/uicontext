import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { Tabs } from "../../src/kit/Tabs.ts"
import { find, mount, until } from "./harness.ts"

// Tabs that outgrow their container stay on one row that scrolls, keep the selected tab in view and
// mark the edges that hide more.

const values = ["overview", "activity", "runs", "files", "connections", "secrets", "members", "settings"] as const
const Value = Schema.Literals(values)
const Message = UiSchema.TaggedEnum({ Selected: { value: Value } })

const Host = Html.component({
	name: "Host",
	model: Schema.Struct({ value: Value }),
	message: Message,
}).make({
	init: () => ({ value: "settings" }),
	update: { Selected: ($, { value }) => $.evolve({ value }) },
	view: (h, model) =>
		Tabs(h, {
			label: "Workflow",
			value: model.value,
			items: values.map((value) => ({ value, label: value[0]!.toUpperCase() + value.slice(1) })),
			panelMode: "shared",
			onSelect: (value) => Message.Selected({ value }),
			panel: (value) => h.p.attr("id", "panel").children(value),
		}),
})

let dispose = async () => {}
afterEach(() => dispose())

const inView = (scroller: HTMLElement, tab: HTMLElement) => {
	const s = scroller.getBoundingClientRect()
	const t = tab.getBoundingClientRect()
	return t.left >= s.left - 1 && t.right <= s.right + 1
}

describe("Tabs that overflow", () => {
	it("stay on one row, show the selected tab, and fade the edge that hides more", async () => {
		const mounted = mount(Host, {}, { width: 260, height: 200 })
		dispose = mounted.dispose
		const list = await find<HTMLElement>(mounted.root, '[role="tablist"]')
		const scroller = list.parentElement!
		const tabs = [...list.querySelectorAll<HTMLElement>('[role="tab"]')]
		expect(new Set(tabs.map((t) => Math.round(t.getBoundingClientRect().top))).size).toBe(1)
		const settings = tabs.at(-1)!
		await until(() => inView(scroller, settings), "the selected last tab scrolls into view")
		await until(() => scroller.hasAttribute("data-more-start") && !scroller.hasAttribute("data-more-end"), "only the start hides more")
		await userEvent.click(settings)
		await userEvent.keyboard("{Home}{Enter}")
		await until(() => mounted.root.querySelector("#panel")?.textContent === "overview", "Home then Enter selects the first tab")
		await until(() => inView(scroller, tabs[0]!) && scroller.hasAttribute("data-more-end"), "the first tab is in view and the end hides more")
	})
})
