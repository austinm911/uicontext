import { Html } from "@effect/ui/html"
import { DirectionProvider } from "@effect/ui-kit"
import { Schema } from "effect"
import { afterEach, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { DeliverableViewer } from "../../src/kit/Deliverable.ts"
import { Gallery } from "../../src/kit/Gallery.ts"
import { TabStrip } from "../../src/kit/TabStrip.ts"
import { find, mount, until } from "./harness.ts"

// In right-to-left text Left moves forward through a sequence, as Right does in English.

const Host = Html.component({
	name: "RtlArrowsHost",
	props: Schema.Struct({ direction: Schema.Literals(["ltr", "rtl"]) }),
	model: Schema.Null,
	message: Schema.Never,
}).make({
	init: () => null,
	update: {},
	view: (h) =>
		DirectionProvider(h, {
			props: { direction: h.props.direction },
			view: () =>
				h.div.attrs({ dir: h.props.direction, style: "display: grid; gap: 24px" }).children(
					Gallery(h, { props: { label: "Accounts", records: ["Northwind", "Halcyon", "Bluebird"].map((title, i) => ({ id: `a${i}`, title, values: {} })), fields: [] } }),
					TabStrip(h, { props: { label: "Open tabs", tabs: [{ id: "one", label: "One" }, { id: "two", label: "Two" }, { id: "three", label: "Three" }], current: "one" } }),
					DeliverableViewer(h, { props: { id: "d", name: "Q3.pptx", content: { _tag: "Slides", slides: [{ cover: true, title: "Q3" }, { title: "Revenue" }, { title: "Forecast" }] } } }),
				),
		}),
})

let dispose = async () => {}
afterEach(() => dispose())

const focused = () => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent?.trim()

for (const [direction, forward, back] of [["ltr", "ArrowRight", "ArrowLeft"], ["rtl", "ArrowLeft", "ArrowRight"]] as const) {
	it(`steps through cards, tabs and slides in reading order (${direction})`, async () => {
		const mounted = mount(Host, { direction }, { height: 1400 })
		dispose = mounted.dispose
		const { root } = mounted

		const card = await find<HTMLButtonElement>(root, "button[aria-label='Northwind']")
		card.focus()
		await userEvent.keyboard(`{${forward}}`)
		expect(focused()).toBe("Halcyon")
		await userEvent.keyboard(`{${back}}`)
		expect(focused()).toBe("Northwind")

		const tab = await find<HTMLElement>(root, "[data-tab-id='one'] [role='tab']")
		tab.focus()
		await userEvent.keyboard(`{${forward}}`)
		await until(() => document.activeElement?.closest("[data-tab-id]")?.getAttribute("data-tab-id") === "two", "the next tab takes focus")

		const stage = await find<HTMLElement>(root, "[aria-roledescription='slide viewer']")
		stage.focus()
		await userEvent.keyboard(`{${forward}}`)
		await until(() => stage.getAttribute("aria-label")?.includes("2 of 3") === true, "the next slide shows")
		await userEvent.keyboard(`{${back}}`)
		await until(() => stage.getAttribute("aria-label")?.includes("1 of 3") === true, "the slide before shows")
	})
}
