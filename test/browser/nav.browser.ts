import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { commands, userEvent } from "vitest/browser"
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
					Expanded: () => undefined,
					Collapsed: () => undefined,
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

describe("K-NAV in the browser", () => {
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
