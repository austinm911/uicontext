import { describe, expect, it } from "vitest"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { ariaKeys, toolbarTitle } from "../src/ActionToolbar.ts"
import { AspectImage } from "../src/AspectRatio.ts"
import { Masonry, masonryLayout } from "../src/Masonry.ts"
import { NavigationMenu } from "../src/NavigationMenu.ts"
import { SelectedIssues } from "../www/src/examples/action-toolbar/bulk.ts"
import { WorkspaceSettings } from "../www/src/examples/input-group/demo.ts"
import { ssr, textOf } from "./kit-harness.ts"

const page = (view: (h: Html.H<never>) => unknown) =>
	Html.component({ name: "Page", model: Schema.Struct({}), message: Schema.Never }).make({ init: () => ({}), update: ($) => $.model, view: (h) => view(h as never) as never })

describe("masonry", () => {
	it("puts each item in the shortest column, in order", () => {
		const items = [{ key: "a", ratio: 2 }, { key: "b", ratio: 0.5 }, { key: "c", ratio: 0.5 }, { key: "d", ratio: 1 }]
		const { places } = masonryLayout(items, 2)
		expect(places.map((p) => p.column)).toEqual([0, 1, 1, 1])
		expect(places[2]).toEqual({ column: 1, ratios: 0.5, extras: 0, above: 1 })
		// one column stacks them all
		expect(masonryLayout(items, 1).places.map((p) => p.above)).toEqual([0, 1, 2, 3])
	})

	it("counts fixed heights, such as captions, when choosing", () => {
		const { places } = masonryLayout([{ key: "a", ratio: 1, extra: 400 }, { key: "b", ratio: 1.5 }, { key: "c", ratio: 1 }], 2)
		expect(places.map((p) => p.column)).toEqual([0, 1, 1])
	})

	it("keeps the items in their own order in the page, and says where each goes per column count", async () => {
		const html = await ssr(page((h) => Masonry(h, { label: "Photos", maxColumns: 2, items: [{ key: "a", ratio: 1 }, { key: "b", ratio: 1 }], item: (item) => h.span.children(item.key) })), {})
		expect(html).toContain('aria-label="Photos"')
		expect(textOf(html)).toBe("a b")
		// b's place two columns across, and no layout for three
		expect(html).toContain(":calc(1 * (((100cqi - 12px) / 2) + 12px))")
		expect(html).not.toContain("100cqi - 24px")
	})
})

describe("action toolbar", () => {
	it("writes shortcuts for the tooltip and for aria-keyshortcuts", () => {
		expect(toolbarTitle({ label: "Bold", shortcut: "mod+b" })).toBe("Bold (⌘B)")
		expect(ariaKeys("mod+shift+x")).toBe("Meta+Shift+X Control+Shift+X")
		expect(ariaKeys("escape")).toBe("Escape")
	})

	it("is a named toolbar with one Tab stop", async () => {
		const html = await ssr(SelectedIssues, {})
		expect(html).toMatch(/role="toolbar"/)
		expect(html).toContain('aria-label="Selected issues"')
		expect(html.match(/tabindex="0"/g)).toHaveLength(1)
		expect(textOf(html)).toContain("3 selected")
	})
})

describe("navigation menu", () => {
	it("marks the page showing, and the group that holds it", async () => {
		const html = await ssr(NavigationMenu, {
			label: "Main",
			current: "/b",
			items: [{ _tag: "Link", label: "A", href: "/a" }, { _tag: "Group", value: "g", label: "Group", links: [{ label: "B", href: "/b" }] }],
		})
		expect(html).toContain('aria-label="Main"')
		expect(html).toMatch(/<button[^>]*data-current[^>]*>Group/)
		expect(html).not.toMatch(/<a[^>]*data-current/)
	})
})

describe("aspect ratio and input addons", () => {
	it("names a missing picture by its alt text", async () => {
		const html = await ssr(page((h) => AspectImage(h, { ratio: "1", alt: "Walnut board" })), {})
		expect(html).toContain('role="img"')
		expect(html).toContain('aria-label="Walnut board"')
		expect(html).toMatch(/style="[^"]*aspect-?ratio:1"/iu)
	})

	it("hides fixed words from screen readers and names an icon button", async () => {
		const html = await ssr(WorkspaceSettings, {})
		expect(html).toMatch(/aria-hidden="true"[^>]*>app\.acme\.com\//)
		expect(html).toContain('aria-label="Show key"')
	})
})
