import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { commands } from "vitest/browser"
import { AppShell } from "../../src/kit/AppShell.ts"
import { find, mount, until } from "./harness.ts"

// K-SHELL in a real browser: dragging the sidebar's edge with the mouse, and the narrow frame's drawer.

const HostMessage = UiSchema.TaggedEnum({ Heard: { event: Schema.String } })

const Host = Html.component({
	name: "Host",
	model: Schema.Struct({ heard: Schema.Array(Schema.String) }),
	message: HostMessage,
}).make({
	init: () => ({ heard: [] }),
	update: { Heard: ($, { event }) => $.evolve({ heard: (h) => [...h, event] }) },
	view: (h, model) =>
		h.div.attrs({ style: "height: 100%" }).children(
			AppShell(h, {
				props: { label: "Workspace" },
				onEmit: (event) =>
					event._tag === "ResizedSidebar" ? HostMessage.Heard({ event: `sidebar:${event.width}` }) : undefined,
				slots: {
					sidebar: h.a.attrs({ href: "#inbox" }).children("Inbox"),
					main: h.p.children("The page"),
				},
			}),
			h.output.children(model.heard.join(" ")),
		),
})

let dispose = async () => {}
afterEach(() => dispose())

const EDGE = '[role="separator"][aria-label="Resize workspace"]'

describe("K-SHELL in the browser", () => {
	it("resizes the sidebar by dragging its edge, within its limits, and reports where it stopped", async () => {
		const mounted = mount(Host, {}, { width: 1000, height: 500 })
		dispose = mounted.dispose
		const edge = await find(mounted.root, EDGE)
		const sidebar = await find(mounted.root, '[aria-label="Workspace"][popover]')
		const width = sidebar.getBoundingClientRect().width
		expect(edge.getAttribute("aria-valuenow")).toBe("244")
		await commands.dragBy(EDGE, 100, 0)
		await until(
			() => (mounted.root.querySelector("output")?.textContent ?? "").startsWith("sidebar:"),
			"the drop is reported",
		)
		const reported = Number((mounted.root.querySelector("output")!.textContent ?? "").replace("sidebar:", ""))
		expect(reported).toBeGreaterThan(330)
		expect(reported).toBeLessThan(360)
		expect(edge.getAttribute("aria-valuenow")).toBe(String(reported))
		// the width is written on the frame through the CSSOM, and the sidebar follows it
		await until(() => Math.abs(sidebar.getBoundingClientRect().width - reported) < 2, "the sidebar takes the width")
		expect(sidebar.getBoundingClientRect().width).toBeGreaterThan(width + 80)
		// past the maximum, it stops at the maximum
		await commands.dragBy(EDGE, 500, 0)
		await until(() => edge.getAttribute("aria-valuenow") === "420", "the sidebar stops at its maximum")
	})

	it("turns the sidebar into a drawer on a narrow frame, which a link closes", async () => {
		const mounted = mount(Host, {}, { width: 500, height: 500 })
		dispose = mounted.dispose
		const sidebar = await find(mounted.root, '[aria-label="Workspace"][popover]')
		await until(() => !sidebar.checkVisibility(), "the sidebar is hidden on a narrow frame")
		const open = [...mounted.root.querySelectorAll<HTMLButtonElement>("button[aria-controls]")].find((b) =>
			b.checkVisibility(),
		)!
		// the shell measures its frame once it's in the page
		await until(() => open.getAttribute("aria-expanded") === "false", "the shell knows its frame is narrow")
		open.click()
		await until(() => sidebar.matches(":popover-open"), "the drawer opens")
		expect(open.getAttribute("aria-expanded")).toBe("true")
		sidebar.querySelector<HTMLAnchorElement>('a[href="#inbox"]')!.click()
		await until(() => !sidebar.matches(":popover-open"), "following a link closes the drawer")
	})
})
