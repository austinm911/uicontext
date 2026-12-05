import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { afterEach, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { movePage, PageSection, PageTree, TreePage } from "../../src/kit/PageTree.ts"
import { find, mount, until } from "./harness.ts"

// A tree of pages is one Tab stop: a row's ⋯ menu opens with Shift+F10 and gives focus back to the row.

const pages = [
	{ id: "handbook", title: "Team handbook", section: "workspace" as const },
	{ id: "onboarding", title: "Onboarding", parent: "handbook" },
	{ id: "time-off", title: "Time off", parent: "handbook" },
]

let dispose = async () => {}
afterEach(() => dispose())

it("keeps row menus out of the Tab order and returns focus to the row from one", async () => {
	const mounted = mount(PageTree, { label: "Pages", pages, current: "onboarding" }, { width: 320 })
	dispose = mounted.dispose
	const row = await find<HTMLElement>(mounted.root, "[role=treeitem][aria-current=page]")
	const menuButtons = [...mounted.root.querySelectorAll<HTMLButtonElement>("button[aria-label^='Actions for']")]
	expect(menuButtons.length).toBeGreaterThan(0)
	expect(menuButtons.every((b) => b.tabIndex === -1)).toBe(true)
	row.focus()
	await userEvent.keyboard("{Shift>}{F10}{/Shift}")
	await until(() => document.activeElement?.closest("[role=menu]") !== null, "the row's menu opens")
	await userEvent.keyboard("{Escape}")
	await until(() => document.activeElement === row, "focus is back on the row")
})

const MoveMessage = UiSchema.TaggedEnum({ Moved: { page: Schema.String, parent: Schema.NullOr(Schema.String), section: PageSection, before: Schema.NullOr(Schema.String) } })
const Movable = Html.component({ name: "PageTreeMoveHost", model: Schema.Struct({ pages: Schema.Array(TreePage) }), message: MoveMessage }).make({
	init: () => ({ pages }),
	update: { Moved: ($, move) => $.evolve({ pages: (p) => movePage(p, move) }) },
	view: (h, model) =>
		PageTree(h, {
			props: { label: "Pages", pages: model.pages, current: "time-off" },
			onEmit: {
				RequestedMove: (move) => MoveMessage.Moved(move),
				RequestedOpen: () => undefined,
				RequestedRename: () => undefined,
				RequestedCreate: () => undefined,
				RequestedFavorite: () => undefined,
				RequestedDuplicate: () => undefined,
				RequestedDelete: () => undefined,
				RequestedCopyLink: () => undefined,
				RequestedExpand: () => undefined,
			},
		}),
})

it("Mod+Z puts a moved page back and says so", async () => {
	const mounted = mount(Movable, {}, { width: 320 })
	dispose = mounted.dispose
	const order = () => [...mounted.root.querySelectorAll("[role=treeitem]")].map((r) => r.getAttribute("aria-label")).join(",")
	const timeOff = await find<HTMLElement>(mounted.root, "[role=treeitem][aria-label^='Time off']")
	const before = order()
	timeOff.focus()
	await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}")
	await until(() => order() !== before, "the page moves up")
	await userEvent.keyboard("{Control>}z{/Control}")
	await until(() => order() === before, "Mod+Z puts it back")
	expect(mounted.root.querySelector("[aria-live=polite]")?.textContent).toContain("Moved back “Time off”")
})
