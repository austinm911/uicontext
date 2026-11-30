import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Locator, TestHost } from "@effect/ui/testing"
import { Effect, Schema } from "effect"
import { describe, expect, it } from "vitest"
import { AppShell } from "../src/kit/AppShell.ts"
import { run, ssr, withAgent } from "./kit-harness.ts"

// K-SHELL: the frame. Its landmarks and slots on the server, the sidebar's collapse and keyboard
// resize, the panel's close request, and its agent contract.

const HostMessage = UiSchema.TaggedEnum({ Heard: { event: Schema.String } })

const Host = Html.component({
	name: "Host",
	props: Schema.Struct({ panel: Schema.Boolean, ownHeader: Schema.optional(Schema.Boolean) }),
	model: Schema.Struct({ heard: Schema.Array(Schema.String) }),
	message: HostMessage,
}).make({
	init: () => ({ heard: [] }),
	update: { Heard: ($, { event }) => $.evolve({ heard: (h) => [...h, event] }) },
	view: (h, model) =>
		h.div.children(
			AppShell(h, {
				props: {
					label: "Workspace",
					panelOpen: h.props.panel,
					panelLabel: "Agent",
					agentId: "shell",
					panelHeader: h.props.ownHeader !== true,
				},
				onEmit: {
					ToggledSidebar: ({ collapsed }) => HostMessage.Heard({ event: `collapsed:${collapsed}` }),
					ResizedSidebar: ({ width }) => HostMessage.Heard({ event: `sidebar:${width}` }),
					ResizedPanel: ({ width }) => HostMessage.Heard({ event: `panel:${width}` }),
					RequestedClosePanel: () => HostMessage.Heard({ event: "close-panel" }),
				},
				slots: {
					sidebar: h.p.children("the nav"),
					main: h.p.children("the page"),
					panel: h.p.children("the agent"),
					banner: h.p.children("the banner"),
				},
			}),
			h.output.children(model.heard.join(" ")),
		),
})

const key = (k: string) => ({ key: k, shift: false, ctrl: false, meta: false, alt: false })
const heard = (root: TestHost.TestRoot<any, any, any, any>) => Locator.textOf(root.get(Locator.tag("output")))

describe("K-SHELL", () => {
	it("renders the sidebar, a main landmark with the banner first, the panel, and resizers on the server", async () => {
		const html = await ssr(Host, { panel: true })
		expect(html).toMatch(/aria-label="Workspace"[^>]*popover="auto"|popover="auto"[^>]*aria-label="Workspace"/u)
		expect(html).toMatch(/<main[^>]*>.*the banner.*the page.*<\/main>/su)
		expect(html).toMatch(/<aside [^>]*aria-label="Agent"/u)
		expect(html).toMatch(
			/role="separator"[^>]*aria-label="Resize workspace"[^>]*aria-valuenow="244"|aria-label="Resize workspace"[^>]*aria-valuenow="244"/u,
		)
		expect(html.indexOf("the nav")).toBeLessThan(html.indexOf("the page"))
		const closed = await ssr(Host, { panel: false })
		expect(closed).not.toContain("the agent")
	})

	it("leaves out its own panel header for a panel that draws one", async () => {
		expect(await ssr(Host, { panel: true })).toContain('aria-label="Close agent"')
		const own = await ssr(Host, { panel: true, ownHeader: true })
		expect(own).toContain("the agent")
		expect(own).not.toContain('aria-label="Close agent"')
	})

	it("collapses and shows the sidebar from its buttons", () =>
		run(
			Effect.gen(function* () {
				const root = yield* TestHost.mount(Host, { panel: false })
				yield* TestHost.settle
				// the rail and the sidebar each have one; the sidebar's is the one people see while it shows
				Locator.fire(root.all(Locator.attr("aria-label", "Hide workspace")).at(-1)!, "click", {})
				yield* TestHost.settle
				expect(heard(root)).toBe("collapsed:true")
				// collapsed: no resizer, and the rail's button says what it will do
				expect(root.query(Locator.attr("role", "separator"))).toBeUndefined()
				const show = root.all(Locator.attr("aria-label", "Show workspace"))
				expect(show.length).toBeGreaterThan(0)
				expect(show[0]!.attrs).toMatchObject({ "aria-expanded": "false" })
				Locator.fire(show[0]!, "click", {})
				yield* TestHost.settle
				expect(heard(root)).toBe("collapsed:true collapsed:false")
			}),
		))

	it("resizes the sidebar from the keyboard, within its limits", () =>
		run(
			Effect.gen(function* () {
				const root = yield* TestHost.mount(Host, { panel: true })
				yield* TestHost.settle
				const sidebar = () => root.get(Locator.attr("aria-label", "Resize workspace"))
				Locator.fire(sidebar(), "keydown", key("ArrowRight"))
				yield* TestHost.settle
				expect(sidebar().attrs).toMatchObject({ "aria-valuenow": "260" })
				Locator.fire(sidebar(), "keydown", key("End"))
				Locator.fire(sidebar(), "keydown", key("ArrowRight"))
				yield* TestHost.settle
				expect(sidebar().attrs).toMatchObject({ "aria-valuenow": "420" })
				Locator.fire(sidebar(), "keydown", key("Home"))
				yield* TestHost.settle
				expect(sidebar().attrs).toMatchObject({ "aria-valuenow": "200" })
				// the panel sits on the end side: ArrowLeft widens it
				Locator.fire(root.get(Locator.attr("aria-label", "Resize agent")), "keydown", key("ArrowLeft"))
				yield* TestHost.settle
				expect(heard(root)).toBe("sidebar:260 sidebar:420 sidebar:420 sidebar:200 panel:396")
				Locator.fire(root.get(Locator.attr("aria-label", "Close agent")), "click", {})
				yield* TestHost.settle
				expect(heard(root)).toContain("close-panel")
			}),
		))

	it("lets agents read the frame, toggle the sidebar and close the panel", () =>
		run(
			Effect.gen(function* () {
				const { snapshot, act } = yield* withAgent(Host, { panel: true }, { allow: ["AppShell.*"] })
				expect((yield* snapshot("shell")).state).toEqual({ sidebar: "shown", sidebarWidth: 244, panel: true })
				const toggled = yield* act([{ id: "shell", action: "RequestedToggleSidebar" }])
				expect(toggled.results[0].after.sidebar).toBe("collapsed")
				const closed = yield* act([{ id: "shell", action: "ClickedClosePanel" }])
				expect(closed.results[0].error).toBeUndefined()
			}),
		))
})
