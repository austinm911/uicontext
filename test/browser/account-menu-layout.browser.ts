import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { afterEach, expect, it } from "vitest"
import { page, userEvent } from "vitest/browser"
import { AccountMenu } from "../../src/kit/AccountMenu.ts"
import { find, mount, until } from "./harness.ts"

const Host = Html.component({
	name: "AccountMenuLayout",
	props: Schema.Struct({ name: Schema.String, workspace: Schema.Boolean }),
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) =>
		h.div.attrs({ style: "display: flex; overflow: hidden; padding-inline: 8px 44px" }).children(
			AccountMenu(h, {
				props: {
					person: { id: "u1", name: h.props.name, kind: "person" },
					workspace: h.props.workspace ? { id: "workspace", name: h.props.name, mark: "W" } : undefined,
					items: [{ id: "settings", label: "Settings", href: "#settings" }],
				},
				onEmit: { RequestedItem: () => undefined, RequestedWorkspace: () => undefined, RequestedSignOut: () => undefined },
			}),
		),
})

let dispose = async () => {}
afterEach(() => dispose())

it.each([
	{ name: "A long account name for a compact sidebar", workspace: false, truncated: true },
	{ name: "A long workspace name for a compact sidebar", workspace: true, truncated: true },
	{ name: "Acme", workspace: true, truncated: false },
])("keeps the full accessible name and visible trigger controls for $name", async ({ name, workspace, truncated }) => {
	const mounted = mount(Host, { name, workspace }, { width: 244 })
	dispose = mounted.dispose
	const trigger = page.getByRole("button", { name: `${name}, account menu`, exact: true })
	await expect.element(trigger).toBeVisible()
	const button = await find<HTMLButtonElement>(mounted.root, 'button[aria-haspopup="menu"]')
	const row = await find(mounted.root, "div")
	const [mark, label, chevron] = button.children
	if (mark === undefined || label === undefined || chevron === undefined) throw new Error("The trigger needs three parts.")
	await until(() => getComputedStyle(label).textOverflow === "ellipsis", "the label's StyleX rules have loaded")
	const contentRight = row.getBoundingClientRect().right - Number.parseFloat(getComputedStyle(row).paddingRight)
	expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(contentRight + 1)
	expect(mark.getBoundingClientRect().width).toBeGreaterThan(0)
	expect(label.textContent).toBe(name)
	expect(label.clientWidth).toBeGreaterThan(0)
	expect(label.scrollWidth > label.clientWidth).toBe(truncated)
	const cue = chevron.getBoundingClientRect()
	expect(cue.width).toBeGreaterThan(0)
	expect(chevron.textContent).toBe("⌄")
	expect(button.contains(document.elementFromPoint(cue.x + cue.width / 2, cue.y + cue.height / 2))).toBe(true)

	button.focus()
	await userEvent.keyboard("{Enter}")
	await until(() => button.getAttribute("aria-expanded") === "true", "Enter opens the account menu")
	await until(() => document.activeElement?.textContent === "Settings", "the first item receives focus")
	await userEvent.keyboard("{Escape}")
	await until(() => button.getAttribute("aria-expanded") === "false", "Escape closes the account menu")
	await until(() => document.activeElement === button, "the original trigger receives focus")
})
