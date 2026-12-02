import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { AccountMenu } from "../../src/kit/AccountMenu.ts"
import { find, mount, until } from "./harness.ts"

// The account menu in a real browser: the popover opens from the keyboard with focus on its first entry,
// arrows move real focus, Escape closes it with focus back on the button, and a click outside closes it.

const Host = Html.component({ name: "Host", model: Schema.Struct({}), message: Schema.Never }).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) =>
		h.div.children(
			AccountMenu(h, {
				props: {
					person: { id: "u1", name: "Ana Lima", kind: "person", email: "ana@example.com" },
					workspace: { id: "acme", name: "Acme" },
					items: [{ id: "settings", label: "Settings", href: "#settings" }],
				},
				onEmit: { RequestedItem: () => undefined, RequestedWorkspace: () => undefined, RequestedSignOut: () => undefined },
			}),
		),
})

let dispose = async () => {}
afterEach(() => dispose())

describe("K-SHELL account menu in the browser", () => {
	it("opens from the keyboard onto its first entry, moves focus, and Escape gives it back", async () => {
		const mounted = mount(Host, {}, { width: 320, height: 400 })
		dispose = mounted.dispose
		const button = await find<HTMLButtonElement>(mounted.root, 'button[aria-haspopup="menu"]')
		const menu = await find(mounted.root, '[role="menu"]')
		// the menu role is on the popup, inside the popover that places it
		const open = () => menu.closest("[popover]")?.matches(":popover-open") === true
		button.focus()
		await userEvent.keyboard("{ArrowDown}")
		await until(() => open(), "the menu opens")
		await until(() => document.activeElement?.textContent === "Settings", "focus is on the first entry")
		// the menu sits under its button
		expect(menu.getBoundingClientRect().top).toBeGreaterThanOrEqual(button.getBoundingClientRect().bottom - 1)
		await userEvent.keyboard("{ArrowDown}")
		await until(() => document.activeElement?.textContent === "Sign out", "ArrowDown moves focus")
		await userEvent.keyboard("{Escape}")
		await until(() => !open(), "Escape closes it")
		await until(() => document.activeElement === button, "focus is back on the button")
		expect(button.getAttribute("aria-expanded")).toBe("false")
		// Enter opens it too (the button's own click), and a click outside closes it
		await userEvent.keyboard("{Enter}")
		await until(() => open(), "Enter opens it")
		// the open menu covers what's under it: click the frame's empty bottom corner
		await userEvent.click(mounted.root, { position: { x: 300, y: 390 } })
		await until(() => !open(), "a click outside closes it")
		await until(() => button.getAttribute("aria-expanded") === "false", "the button says so")
	})
})
