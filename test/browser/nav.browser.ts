import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { commands, page, userEvent } from "vitest/browser"
import { Nav, NavItem } from "../../src/kit/Nav.ts"
import { find, mount, until } from "./harness.ts"

// K-NAV in a real browser: a mouse drag puts an item before another or inside it, and an item moved
// with Alt+arrows keeps focus in its new place. The host applies each move, as an app would.

const HostMessage = UiSchema.TaggedEnum({
	Moved: { id: Schema.String, into: Schema.NullOr(Schema.String), before: Schema.optional(Schema.NullOr(Schema.String)) },
})

const start: ReadonlyArray<NavItem> = [
	{ id: "alpha", label: "Alpha", href: "#alpha", movable: true, accepts: true },
	{ id: "beta", label: "Beta", href: "#beta", movable: true, accepts: true },
	{ id: "gamma", label: "Gamma", href: "#gamma", movable: true, accepts: true },
]

/** Takes `id` out and puts it under `into`, before `before` (or last). */
const apply = (items: ReadonlyArray<NavItem>, id: string, into: string | null, before: string | null | undefined) => {
	const moving = items.find((i) => i.id === id)!
	const rest = items.filter((i) => i.id !== id)
	const placed: NavItem = into === null ? { ...moving, parent: undefined } : { ...moving, parent: into }
	const at = before === undefined || before === null ? -1 : rest.findIndex((i) => i.id === before)
	return at === -1 ? [...rest, placed] : [...rest.slice(0, at), placed, ...rest.slice(at)]
}

const Host = Html.component({
	name: "Host",
	model: Schema.Struct({ items: Schema.Array(NavItem), moves: Schema.Array(Schema.String) }),
	message: HostMessage,
}).make({
	init: () => ({ items: start, moves: [] }),
	update: {
		Moved: ($, { id, into, before }) =>
			$.evolve({
				items: (items) => apply(items, id, into, before),
				moves: (m) => [...m, `${id}>${into}${before === undefined ? "" : `^${before}`}`],
			}),
	},
	view: (h, model) =>
		h.div.children(
			Nav(h, {
				props: {
					label: "Workspace",
					sections: [{ id: "pages", title: "Pages", reorderable: true, accepts: true, items: model.items }],
					expanded: ["alpha", "beta", "gamma"],
				},
				onEmit: {
					RequestedOpen: () => undefined,
					RequestedAction: () => undefined,
					RequestedAdd: () => undefined,
					RequestedMove: ({ id, into, before }) => HostMessage.Moved({ id, into, before }),
					RequestedExpand: () => undefined,
					RequestedCollapse: () => undefined,
				},
			}),
			h.output.children(model.moves.join(" ")),
		),
})

let dispose = async () => {}
afterEach(() => dispose())

const order = (root: ParentNode) =>
	[...root.querySelectorAll<HTMLElement>('[role="treeitem"]')].map(
		(row) => `${row.getAttribute("aria-level")}:${row.textContent?.replace("›", "")}`,
	)
const moves = (root: ParentNode) => root.querySelector("output")?.textContent ?? ""

const LabelHost = Html.component({
	name: "NavLabelHost",
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ({ model }) => model,
	view: (h) => Nav(h, {
		props: {
			label: "Workspace",
			current: "memory",
			expanded: ["tasks"],
			sections: [{ id: "main", items: [
				{ id: "home", label: "Home", href: "#home", glyph: { _tag: "Text", text: "◎" } },
				{ id: "tasks", label: "Tasks", href: "#tasks", glyph: { _tag: "Text", text: "☰" }, hasChildren: true, attention: true, count: 2, countLabel: "unread" },
				{ id: "memory", label: "Memory", href: "#memory", glyph: { _tag: "Text", text: "≡" } },
			] }],
		},
		onEmit: () => undefined,
	}),
})

describe("K-NAV in the browser", () => {
	it("names links from labels and retains attention, counts, and state", async () => {
		const mounted = mount(LabelHost, {}, { width: 280, height: 400 })
		dispose = mounted.dispose
		const home = await find<HTMLAnchorElement>(mounted.root, 'a[href="#home"]')
		const memory = await find<HTMLAnchorElement>(mounted.root, 'a[href="#memory"]')
		const tasks = await find<HTMLAnchorElement>(mounted.root, 'a[href="#tasks"]')

		await expect.element(page.getByRole("treeitem", { name: "Home", exact: true })).toHaveAttribute("href", "#home")
		await expect.element(page.getByRole("treeitem", { name: "Memory", exact: true })).toHaveAttribute("href", "#memory")
		await expect.element(page.getByRole("treeitem", { name: /^Tasks\s*,\s*needs you\s*,\s*2 unread$/u })).toHaveAttribute("href", "#tasks")
		expect(home.textContent).toContain("◎")
		expect(memory.textContent).toContain("≡")
		expect(tasks.textContent).toContain("☰")
		expect(memory.getAttribute("aria-current")).toBe("page")
		expect(tasks.getAttribute("aria-expanded")).toBe("true")
	})

	it("puts an item before another by dragging it to that row's top edge, and inside by its middle", async () => {
		const mounted = mount(Host, {}, { width: 280, height: 400 })
		dispose = mounted.dispose
		const gamma = await find(mounted.root, 'a[href="#gamma"]')
		const alpha = await find(mounted.root, 'a[href="#alpha"]')
		// from Gamma's middle to Alpha's top edge (a row is 28px; Alpha is two rows up)
		const up = alpha.getBoundingClientRect().top + 3 - (gamma.getBoundingClientRect().top + 14)
		await commands.dragBy('a[href="#gamma"]', 0, up)
		await until(() => moves(mounted.root) === "gamma>null^alpha", "the drop asks to put Gamma first")
		await until(() => order(mounted.root).join(",") === "1:Gamma,1:Alpha,1:Beta", "the host applies it")
		// Beta onto Alpha's middle: inside it
		const beta = await find(mounted.root, 'a[href="#beta"]')
		const alphaNow = await find(mounted.root, 'a[href="#alpha"]')
		const middle = alphaNow.getBoundingClientRect().top + 14 - (beta.getBoundingClientRect().top + 14)
		await commands.dragBy('a[href="#beta"]', 0, middle)
		await until(() => moves(mounted.root).endsWith("beta>alpha"), "the drop asks to put Beta inside Alpha")
		await until(() => order(mounted.root).join(",") === "1:Gamma,1:Alpha,2:Beta", "Beta is under Alpha")
		// the drop indicator is gone once the drag ends
		const shadows = [...mounted.root.querySelectorAll<HTMLElement>('[role="treeitem"]')].map(
			(row) => getComputedStyle(row).boxShadow,
		)
		expect(shadows.every((s) => s === "none")).toBe(true)
	})

	it("keeps focus on an item moved with Alt+arrows, through each move the host applies", async () => {
		const mounted = mount(Host, {}, { width: 280, height: 400 })
		dispose = mounted.dispose
		const gamma = await find(mounted.root, 'a[href="#gamma"]')
		gamma.focus()
		await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}")
		await until(() => order(mounted.root).join(",") === "1:Alpha,1:Gamma,1:Beta", "Gamma moves up")
		await until(() => document.activeElement?.getAttribute("href") === "#gamma", "focus stays on Gamma")
		// into Alpha, the item above: the row moves to another list, and focus follows it
		await userEvent.keyboard("{Alt>}{ArrowRight}{/Alt}")
		await until(() => order(mounted.root).join(",") === "1:Alpha,2:Gamma,1:Beta", "Gamma moves into Alpha")
		await until(() => document.activeElement?.getAttribute("href") === "#gamma", "focus follows Gamma")
		await userEvent.keyboard("{Alt>}{ArrowLeft}{/Alt}")
		await until(() => order(mounted.root).join(",") === "1:Alpha,1:Gamma,1:Beta", "Gamma moves out")
		await until(() => document.activeElement?.getAttribute("href") === "#gamma", "focus follows Gamma out")
		expect(moves(mounted.root)).toBe("gamma>null^beta gamma>alpha^null gamma>null^beta")
		// plain arrows still move focus, and the next move is that item's
		await userEvent.keyboard("{ArrowDown}{Alt>}{ArrowUp}{/Alt}")
		await until(() => order(mounted.root).join(",") === "1:Alpha,1:Beta,1:Gamma", "Beta moves up")
		await until(() => document.activeElement?.getAttribute("href") === "#beta", "focus is on Beta")
	})
})

const ActionsMessage = UiSchema.TaggedEnum({ Heard: { event: Schema.String } })

const ActionsHost = Html.component({
	name: "ActionsHost",
	model: Schema.Struct({ heard: Schema.Array(Schema.String) }),
	message: ActionsMessage,
}).make({
	init: () => ({ heard: [] }),
	update: { Heard: ($, { event }) => $.evolve({ heard: (h) => [...h, event] }) },
	view: (h, model) =>
		h.div.children(
			Nav(h, {
				props: {
					label: "Workspace",
					sections: [
						{
							id: "teams",
							title: "Teams",
							add: "New team",
							items: [
								{
									id: "eng",
									label: "Engineering",
									href: "#eng",
									actions: [
										{ id: "settings", label: "Settings" },
										{ id: "leave", label: "Leave team" },
										{ id: "archive", label: "Archive", disabled: "Only admins can." },
									],
								},
								{ id: "design", label: "Design", href: "#design" },
							],
						},
					],
				},
				onEmit: {
					RequestedOpen: () => undefined,
					RequestedAction: ({ action }) => ActionsMessage.Heard({ event: `action:${action}` }),
					RequestedAdd: () => undefined,
					RequestedMove: () => undefined,
					RequestedExpand: () => undefined,
					RequestedCollapse: () => undefined,
				},
			}),
			h.output.children(model.heard.join(" ")),
		),
})

describe("K-NAV's actions menu and hints in the browser", () => {
	it("opens a row's actions with Shift+F10 on the first one, reaches a disabled one with its reason, and gives focus back", async () => {
		const mounted = mount(ActionsHost, {}, { width: 280, height: 400 })
		dispose = mounted.dispose
		const eng = await find<HTMLAnchorElement>(mounted.root, 'a[href="#eng"]')
		const menu = await find(mounted.root, '[role="menu"]')
		const open = () => menu.closest("[popover]")?.matches(":popover-open") === true
		const focusedText = () => document.activeElement?.textContent ?? ""
		const heard = () => mounted.root.querySelector("output")?.textContent ?? ""
		eng.focus()
		await userEvent.keyboard("{Shift>}{F10}{/Shift}")
		await until(open, "the menu opens")
		await until(() => focusedText() === "Settings", "focus is on the first action")
		// the menu sits under the row's "…" button, once its enter animation has settled
		const more = mounted.root.querySelector<HTMLElement>('button[aria-label="Actions for Engineering"]')!
		await until(
			() => menu.getBoundingClientRect().top >= more.getBoundingClientRect().bottom - 1,
			"the menu sits under its button",
		)
		await userEvent.keyboard("{End}")
		await until(() => focusedText().startsWith("Archive"), "End reaches the disabled action")
		const archive = document.activeElement!
		expect(archive.getAttribute("aria-disabled")).toBe("true")
		const reason = document.getElementById(archive.getAttribute("aria-describedby") ?? "")
		expect(reason?.textContent).toBe("Only admins can.")
		// the reason is on screen, not only in a hover title
		expect(archive.hasAttribute("title")).toBe(false)
		expect(reason!.getBoundingClientRect().height).toBeGreaterThan(0)
		await userEvent.keyboard("{Enter}")
		expect(heard()).toBe("")
		await userEvent.keyboard("{Escape}")
		await until(() => !open(), "Escape closes it")
		await until(() => document.activeElement === eng, "focus is back on the row")
		// typing a letter moves to the action it starts, and Enter picks it
		await userEvent.keyboard("{Shift>}{F10}{/Shift}")
		await until(open, "the menu opens again")
		await until(() => focusedText() === "Settings", "on the first action again")
		await userEvent.keyboard("l")
		await until(() => focusedText() === "Leave team", "typeahead moves to Leave team")
		await userEvent.keyboard("{Enter}")
		await until(() => heard() === "action:leave", "the action is asked for")
		await until(() => !open(), "picking closes it")
		await until(() => document.activeElement === eng, "focus is back on the row after picking")
	})

	it("shows the add button's label in a tooltip on keyboard focus", async () => {
		const mounted = mount(ActionsHost, {}, { width: 280, height: 400 })
		dispose = mounted.dispose
		const add = await find<HTMLButtonElement>(mounted.root, 'button[aria-label="New team"]')
		expect(add.hasAttribute("title")).toBe(false)
		const title = await find<HTMLButtonElement>(mounted.root, "button[aria-controls]")
		title.focus()
		await userEvent.keyboard("{Tab}")
		await until(() => document.activeElement === add, "Tab moves to the add button")
		await until(
			() =>
				[...mounted.root.querySelectorAll<HTMLElement>("[popover]")].some(
					(p) => p.matches(":popover-open") && p.textContent === "New team",
				),
			"its tooltip shows",
		)
	})
})
