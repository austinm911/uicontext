import { Effect } from "effect"
import { HtmlCommand } from "effect/ui/html"
import { Story } from "effect/ui/testing"
import { describe, expect, it } from "vitest"
import { childrenIndex, descendantsOf, pageMenuEntries, PageTree, PageTreeEvents, PageTreeMessage, type TreePage, WaitBeforeExpand } from "../src/kit/PageTree.ts"

// The page tree: renames that would empty a title, drags that can't land, opening a page a drag
// rests on, and staying linear on a large tree.

const pages: ReadonlyArray<TreePage> = [
	{ id: "product", title: "Product", section: "workspace" },
	{ id: "spec", title: "Spec", parent: "product" },
	{ id: "research", title: "Research", parent: "product" },
	{ id: "interview", title: "Interview", parent: "research" },
	{ id: "design", title: "Design", section: "workspace" },
	{ id: "notes", title: "Notes", section: "private" },
]

const story = <A>(f: (s: Story.Steps<typeof PageTree>) => A) =>
	Effect.runPromise(Effect.scoped(Effect.map(Story.make(PageTree, { label: "Pages", pages, current: "spec" }), f)))

describe("PageTree", () => {
	it("refuses an empty title: the page keeps its own", () =>
		story((s) => {
			s.send(PageTreeMessage.PressedRowKey({ key: "workspace:design", press: "F2" }))
			s.resolve(HtmlCommand.Select, { found: true })
			s.send(PageTreeMessage.UpdatedRename({ value: "   " }))
			s.send(PageTreeMessage.PressedRenameKey({ press: "Enter" }))
			expect(s.current.emitted).toEqual([])
			s.resolve(HtmlCommand.Focus, { found: true })
			expect(s.model.renaming).toBeNull()
		}))

	it("shows no drop place where a dragged page can't go: on itself or inside its own subpages", () =>
		story((s) => {
			s.send(PageTreeMessage.StartedDrag({ page: "product" }))
			s.send(PageTreeMessage.DraggedOver({ key: "workspace:product/research", y: 15, height: 30 }))
			expect(s.model.drop).toBeNull()
			s.send(PageTreeMessage.DraggedOver({ key: "workspace:product", y: 15, height: 30 }))
			expect(s.model.drop).toBeNull()
			// a sibling is fine
			s.send(PageTreeMessage.DraggedOver({ key: "workspace:design", y: 2, height: 30 }))
			expect(s.model.drop).toEqual({ key: "workspace:design", place: "before" })
			s.send(PageTreeMessage.EndedDrag())
			expect(s.model.dragging).toBeNull()
			expect(s.model.drop).toBeNull()
		}))

	it("opens a closed page a drag rests on, so its subpages can take the drop", () =>
		story((s) => {
			s.send(PageTreeMessage.StartedDrag({ page: "design" }))
			s.send(PageTreeMessage.DraggedOver({ key: "workspace:product/research", y: 15, height: 30 }))
			expect(s.model.drop).toEqual({ key: "workspace:product/research", place: "inside" })
			s.resolve(WaitBeforeExpand, PageTreeMessage.CompletedHoverWait({ key: "workspace:product/research" }))
			s.emitted(PageTreeEvents.RequestedExpand({ page: "research" }))
			expect(s.model.expanded).toContain("workspace:product/research")
		}))

	it("doesn't open a page the drag already left", () =>
		story((s) => {
			// the drag moved on before the wait ended: no drop place inside the page any more
			s.given({ ...s.model, dragging: "design", drop: null })
			s.send(PageTreeMessage.CompletedHoverWait({ key: "workspace:product/research" }))
			expect(s.current.emitted).toEqual([])
			expect(s.model.expanded).not.toContain("workspace:product/research")
		}))

	it("finds subpages and builds menus in linear time on a large tree", () => {
		const big: Array<TreePage> = []
		for (let t = 0; t < 200; t++) {
			big.push({ id: `t${t}`, title: `Team ${t}`, section: "workspace" })
			for (let c = 0; c < 20; c++) big.push({ id: `t${t}-${c}`, title: `Page ${c}`, parent: `t${t}` })
		}
		const index = childrenIndex(big)
		expect(index.get(null)?.length).toBe(200)
		expect(descendantsOf(index, "t3").size).toBe(20)
		const started = performance.now()
		const byId = new Map(big.map((p) => [p.id, p]))
		for (const page of big.slice(0, 400)) pageMenuEntries({ label: "Pages", pages: big }, page, index, byId)
		expect(performance.now() - started).toBeLessThan(500)
	})
})
