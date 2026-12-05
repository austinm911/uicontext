import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { Menu } from "../../src/Menu.ts"
import { find, mount, until } from "./harness.ts"

// The menu button in a real browser: it opens from the keyboard onto its first item, the arrows move
// real focus, a submenu opens and closes with the side arrows, a checkbox item stays open as it
// toggles, an action closes the menu, and Escape gives focus back to the button.

const Message = UiSchema.TaggedEnum({
	Picked: { value: Schema.String },
	Toggled: { value: Schema.String, checked: Schema.Boolean },
})

const Host = Html.component({
	name: "Host",
	model: Schema.Struct({ picked: Schema.String, pinned: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ picked: "", pinned: false }),
	update: {
		Picked: ($, { value }) => $.evolve({ picked: value }),
		Toggled: ($, { checked }) => $.evolve({ pinned: checked }),
	},
	view: (h, model) =>
		h.div.children(
			Menu(h, {
				props: {
					label: "Issue actions",
					entries: [
						{ _tag: "Item", value: "rename", label: "Rename", shortcut: "r" },
						{
							_tag: "Submenu",
							value: "move",
							label: "Move to",
							entries: [
								{ _tag: "Item", value: "move:billing", label: "Billing" },
								{ _tag: "Item", value: "move:mobile", label: "Mobile app" },
							],
						},
						{ _tag: "Separator" },
						{ _tag: "Checkbox", value: "pinned", label: "Pinned", checked: model.pinned },
						{ _tag: "Item", value: "delete", label: "Delete", tone: "danger" },
					],
				},
				onEmit: {
					RequestedPick: ({ value }) => Message.Picked({ value }),
					RequestedToggle: ({ value, checked }) => Message.Toggled({ value, checked }),
					RequestedPickRadio: () => undefined,
				},
			}),
			h.output.children(model.picked),
		),
})

let dispose = async () => {}
afterEach(() => dispose())

const focusedText = () => document.activeElement?.textContent?.trim() ?? ""

describe("Menu in the browser", () => {
	it("moves through items, opens a submenu, toggles a checkbox item and closes with Escape", async () => {
		const mounted = mount(Host, {}, { width: 400, height: 500 })
		dispose = mounted.dispose
		const button = await find<HTMLButtonElement>(mounted.root, 'button[aria-haspopup="menu"]')
		const menus = () => [...document.querySelectorAll<HTMLElement>('[role="menu"]')]
		const isOpen = (menu: HTMLElement | undefined) => menu?.closest("[popover]")?.matches(":popover-open") === true
		button.focus()
		await userEvent.keyboard("{ArrowDown}")
		await until(() => isOpen(menus()[0]), "the menu opens")
		await until(() => focusedText().startsWith("Rename"), "focus is on the first item")
		await userEvent.keyboard("{ArrowDown}")
		await until(() => focusedText().startsWith("Move to"), "ArrowDown moves to the submenu item")
		const submenuItem = document.activeElement as HTMLElement
		// the submenu trigger is ready once it says it has a popup
		await until(() => (document.activeElement as HTMLElement | null)?.getAttribute("aria-haspopup") === "menu", "the submenu trigger has focus")
		await userEvent.keyboard("{ArrowRight}")
		await until(() => focusedText() === "Billing", "ArrowRight opens the submenu onto its first item")
		expect(submenuItem.getAttribute("aria-expanded")).toBe("true")
		await userEvent.keyboard("{ArrowLeft}")
		await until(() => document.activeElement === submenuItem, "ArrowLeft goes back to its item")
		await until(() => submenuItem.getAttribute("aria-expanded") !== "true", "and closes the submenu")
		// the checkbox item toggles and the menu stays open
		await userEvent.keyboard("{ArrowDown}")
		await until(() => focusedText() === "Pinned", "ArrowDown reaches the checkbox item")
		const pinned = document.activeElement as HTMLElement
		expect(pinned.getAttribute("role")).toBe("menuitemcheckbox")
		expect(pinned.getAttribute("aria-checked")).toBe("false")
		await userEvent.keyboard("{Enter}")
		await until(() => pinned.getAttribute("aria-checked") === "true", "Enter ticks it")
		expect(isOpen(menus()[0])).toBe(true)
		await userEvent.keyboard("{Escape}")
		await until(() => !isOpen(menus()[0]), "Escape closes it")
		await until(() => document.activeElement === button, "focus is back on the button")
		expect(button.getAttribute("aria-expanded")).toBe("false")
	})

	it("an action reports Picked and closes the menu", async () => {
		const mounted = mount(Host, {}, { width: 400, height: 500 })
		dispose = mounted.dispose
		const button = await find<HTMLButtonElement>(mounted.root, 'button[aria-haspopup="menu"]')
		const menu = await find(document, '[role="menu"]')
		const isOpen = () => menu.closest("[popover]")?.matches(":popover-open") === true
		button.focus()
		await userEvent.keyboard("{ArrowDown}")
		await until(() => isOpen(), "the menu opens")
		await until(() => focusedText().startsWith("Rename"), "focus is on Rename")
		await userEvent.keyboard("{Enter}")
		await until(() => mounted.root.querySelector("output")?.textContent === "rename", "the host hears Picked")
		await until(() => !isOpen(), "the menu closes")
		await until(() => document.activeElement === button, "focus is back on the button")
	})

	it("grows from its button on a click and opens at once from the keyboard", async () => {
		const mounted = mount(Host, {}, { width: 400, height: 500 })
		dispose = mounted.dispose
		const button = await find<HTMLButtonElement>(mounted.root, 'button[aria-haspopup="menu"]')
		const popup = () => document.querySelector<HTMLElement>('[role="menu"]')
		await userEvent.click(button)
		await until(() => popup() !== null, "the menu opens")
		const clicked = getComputedStyle(popup()!)
		expect(clicked.transitionProperty).toBe("opacity, transform")
		expect(clicked.transitionDuration).not.toBe("0s")
		// the origin is the button's corner, not the menu's center
		expect(clicked.transformOrigin).not.toBe(`${popup()!.offsetWidth / 2}px ${popup()!.offsetHeight / 2}px`)
		await userEvent.keyboard("{Escape}")
		await until(() => popup()?.closest("[popover]")?.matches(":popover-open") !== true, "the menu closes")
		button.focus()
		await userEvent.keyboard("{Enter}")
		await until(() => popup()?.closest("[popover]")?.matches(":popover-open") === true, "the menu opens again")
		expect(popup()!.hasAttribute("data-instant")).toBe(true)
		expect(getComputedStyle(popup()!).transitionDuration).toBe("0s")
	})
})
