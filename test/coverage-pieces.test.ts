import { describe, expect, it } from "vitest"
import { matchOptions, nextSelected } from "../src/MultiSelect.ts"
import { treeKey, type TreeNode, visibleRows } from "../src/TreeView.ts"
import { OrderDetails } from "../www/src/examples/description-list/demo.ts"
import { FileRows } from "../www/src/examples/context-menu/demo.ts"
import { MentionPreview } from "../www/src/examples/hover-card/demo.ts"
import { TextToolbar } from "../www/src/examples/toggle-group/demo.ts"
import { RepositoryFiles } from "../www/src/examples/tree-view/demo.ts"
import { ssr } from "./kit-harness.ts"
import { Html } from "effect/ui/html"
import { Schema } from "effect"

const nodes: ReadonlyArray<TreeNode> = [
	{ id: "src", parent: null, label: "src" },
	{ id: "src/a.ts", parent: "src", label: "a.ts" },
	{ id: "src/b.ts", parent: "src", label: "b.ts", disabled: true },
	{ id: "lib", parent: null, label: "lib", hasChildren: true },
	{ id: "README.md", parent: null, label: "README.md" },
]

describe("tree view", () => {
	it("shows an open folder's children under it, and a folder still loading", () => {
		expect(visibleRows(nodes, []).map((r) => r.node.id)).toEqual(["src", "lib", "README.md"])
		const rows = visibleRows(nodes, ["src", "lib"])
		expect(rows.map((r) => [r.node.id, r.level, r.position, r.siblings])).toEqual([
			["src", 1, 1, 3],
			["src/a.ts", 2, 1, 2],
			["src/b.ts", 2, 2, 2],
			["lib", 1, 2, 3],
			["README.md", 1, 3, 3],
		])
		expect(rows.find((r) => r.node.id === "lib")?.loading).toBe(true)
	})

	it("survives a node that is its own ancestor", () => {
		const loop: ReadonlyArray<TreeNode> = [{ id: "a", parent: "b", label: "a" }, { id: "b", parent: "a", label: "b" }, { id: "top", parent: null, label: "top" }]
		expect(visibleRows(loop, ["a", "b"]).map((r) => r.node.id)).toEqual(["top"])
	})

	it("moves, opens, closes, skips disabled rows and jumps by typing", () => {
		const expanded = ["src"]
		const rows = visibleRows(nodes, expanded)
		expect(treeKey(rows, expanded, "src/a.ts", "ArrowDown").focus).toBe("lib")
		expect(treeKey(rows, expanded, "src", "ArrowRight").focus).toBe("src/a.ts")
		expect(treeKey(rows, expanded, "src", "ArrowLeft").expanded).toEqual([])
		expect(treeKey(rows, expanded, "src/a.ts", "ArrowLeft").focus).toBe("src")
		expect(treeKey(rows, expanded, "lib", "ArrowRight").expanded).toEqual(["src", "lib"])
		expect(treeKey(rows, expanded, "src", "End").focus).toBe("README.md")
		expect(treeKey(rows, expanded, "src", "r").focus).toBe("README.md")
		expect(treeKey(rows, expanded, "src", "*").expanded).toEqual(["src", "lib"])
		expect(treeKey(rows, expanded, "src/b.ts", "Enter").select).toBeUndefined()
	})
})

describe("multi-select", () => {
	const props = {
		label: "Regions",
		options: [
			{ value: "fra", label: "eu-central-1", description: "Frankfurt" },
			{ value: "gru", label: "sa-east-1", description: "São Paulo" },
			{ value: "sin", label: "ap-southeast-1", disabled: true },
		],
		selected: ["fra"],
		max: 2,
	}

	it("filters by label or description, ignoring case and accents", () => {
		expect(matchOptions(props.options, "sao").map((o) => o.value)).toEqual(["gru"])
		expect(matchOptions(props.options, "EU-").map((o) => o.value)).toEqual(["fra"])
		expect(matchOptions(props.options, "  ")).toHaveLength(3)
	})

	it("refuses a pick past the limit or of a disabled option, but always lets one go", () => {
		expect(nextSelected(props, ["fra", "gru"])).toEqual({ selected: ["fra", "gru"], error: null })
		expect(nextSelected({ ...props, selected: ["fra", "gru"] }, ["fra", "gru", "sin"]).selected).toEqual(["fra", "gru"])
		expect(nextSelected({ ...props, max: 1 }, ["fra", "gru"]).error).toBe("You can pick 1 at most. Remove one first.")
		expect(nextSelected(props, [])).toEqual({ selected: [], error: null })
	})
})

const page = (view: (h: Html.H<never>) => unknown) =>
	Html.component({ name: "Page", model: Schema.Struct({}), message: Schema.Never }).make({ init: () => ({}), update: ($) => $.model, view: (h) => view(h as never) as never })

describe("markup", () => {
	it("gives a tree its roles, levels and one Tab stop", async () => {
		const html = await ssr(RepositoryFiles, {})
		expect(html).toContain('role="tree"')
		expect(html.match(/role="treeitem"/g)?.length).toBeGreaterThan(5)
		expect(html.match(/tabindex="0"/g)).toHaveLength(1)
		expect(html).toMatch(/aria-selected="true"[^>]*tabindex="0"|tabindex="0"[^>]*aria-selected="true"/)
	})

	it("names toggle buttons and marks the pressed ones", async () => {
		const html = await ssr(TextToolbar, {})
		expect(html).toMatch(/aria-label="Bold"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*aria-label="Bold"/)
		expect(html).toContain('aria-label="Text style"')
	})

	it("draws a description list as terms and values", async () => {
		const html = await ssr(page((h) => OrderDetails(h)), {})
		expect(html).toContain("<dl")
		expect(html).toMatch(/<dt[^>]*>Order<\/dt>/)
		expect(html).toContain('aria-label="Copy order"')
	})

	it("keeps the browser's menu off the context areas' text and leaves hover-card links plain", async () => {
		const rows = await ssr(FileRows, {})
		expect(rows.match(/role="listitem"/g)).toHaveLength(4)
		expect(rows).toContain('id="q3-plan"')
		const mentions = await ssr(MentionPreview, {})
		expect(mentions).toContain('href="#people/ada"')
		expect(mentions).not.toContain("aria-expanded")
	})
})
