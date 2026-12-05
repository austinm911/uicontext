import { afterEach, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { CommentFormatting } from "../../www/src/examples/action-toolbar/demo.ts"
import { WorkspaceSettings } from "../../www/src/examples/input-addons/demo.ts"
import { NavigationMenu } from "../../src/NavigationMenu.ts"
import { find, mount, until } from "./harness.ts"

// Action toolbar, navigation menu and input addons by real input: keys and clicks, asserting what the page shows.

const mounted: Array<{ dispose: () => Promise<void> }> = []
afterEach(async () => {
	for (const m of mounted.splice(0)) await m.dispose()
})

it("moves along the toolbar with the arrows and presses a toggle with Enter", async () => {
	const m = mount(CommentFormatting, {}, { width: 640 })
	mounted.push(m)
	const bold = await find(m.root, "button[aria-label=Bold]")
	expect(bold.getAttribute("tabindex")).toBe("0")
	bold.focus()
	await userEvent.keyboard("{ArrowRight}")
	const italic = m.root.querySelector<HTMLElement>("button[aria-label=Italic]")!
	await until(() => document.activeElement === italic, "Right moves to Italic")
	await userEvent.keyboard("{Enter}")
	await until(() => italic.getAttribute("aria-pressed") === "true", "Enter presses it")
	expect(m.root.querySelector("p[role=status]")?.textContent).toBe("Italic on")
	await userEvent.keyboard("{End}")
	await until(() => document.activeElement?.getAttribute("aria-label") === "Undo", "End goes to the last button")
	expect(m.root.querySelectorAll("[role=toolbar] [tabindex='0']")).toHaveLength(1)
})

it("opens a panel from the bar, walks into it with Tab, and Escape goes back", async () => {
	const m = mount(NavigationMenu, {
		label: "Main",
		current: "/reports/revenue",
		items: [
			{ _tag: "Link", label: "Overview", href: "#overview" },
			{ _tag: "Group", value: "reports", label: "Reports", links: [{ label: "Revenue", href: "/reports/revenue" }, { label: "Retention", href: "#retention" }] },
		],
	}, { width: 600 })
	mounted.push(m)
	const trigger = await find(m.root, "button")
	trigger.focus()
	await userEvent.keyboard("{ArrowDown}")
	const revenue = await find(document, "a[aria-current=page]")
	expect(revenue.textContent).toBe("Revenue")
	await userEvent.keyboard("{Tab}")
	await until(() => document.activeElement === revenue, "Tab walks into the panel")
	await userEvent.keyboard("{Escape}")
	await until(() => document.activeElement === trigger, "Escape goes back to the trigger")
})

it("clears a search from its button and shows a hidden key", async () => {
	const m = mount(WorkspaceSettings, {}, { width: 480 })
	mounted.push(m)
	const search = await find<HTMLInputElement>(m.root, "input[type=search]")
	await userEvent.type(search, "billing")
	const clear = await find(m.root, "button")
	expect(clear.textContent).toBe("Clear")
	await userEvent.click(clear)
	await until(() => search.value === "", "Clear empties the search")
	await userEvent.click(m.root.querySelector<HTMLElement>("button[aria-label='Show key']")!)
	await until(() => m.root.querySelector("#api-key")?.getAttribute("type") === "text", "the key shows")
})
