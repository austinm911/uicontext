import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { sx } from "../../../../src/Sx.ts"
import { type TreeNode, TreeView } from "../../../../src/TreeView.ts"
import { color, corner, space, stroke } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longFile } from "../_shared/worst-case.ts"

// a sidebar's width: a long file name, a German compound with nowhere to break, "x", Hebrew and
// Chinese names, a deep path, a folder still loading, and a folder of 1,284 generated files
const styles = stylex.create({
	panel: { inlineSize: "min(100%, 18rem)", padding: space.xs, borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel },
})

const deep = ["packages", "design-system", "src", "components", "navigation", "sidebar"]
const deepIds = deep.map((_, i) => deep.slice(0, i + 1).join("/"))

const nodes: ReadonlyArray<TreeNode> = [
	...deep.map((label, i) => ({ id: deepIds[i]!, parent: i === 0 ? null : deepIds[i - 1]!, label })),
	{ id: "ws", parent: deepIds[deepIds.length - 1]!, label: "WorkspaceSwitcherMenuItemWithKeyboardShortcut.tsx", meta: "12 KB" },
	{ id: "docs", parent: null, label: "docs", meta: "5 items" },
	{ id: "docs/deck", parent: "docs", label: longFile, meta: "1,284.6 MB" },
	{ id: "docs/de", parent: "docs", label: `${germanLabel}.md`, meta: "1 KB" },
	{ id: "docs/x", parent: "docs", label: "x", meta: "0 B" },
	{ id: "docs/he", parent: "docs", label: "מסמך דרישות המוצר.md", meta: "8 KB" },
	{ id: "docs/zh", parent: "docs", label: "王秀英的会议记录 📝", disabled: true },
	{ id: "remote", parent: null, label: "Shared with me", hasChildren: true },
	{ id: "vendor", parent: null, label: "vendor", meta: "1,284 files" },
	...Array.from({ length: 1284 }, (_, i) => ({ id: `vendor/${i}`, parent: "vendor", label: `file-${String(i).padStart(4, "0")}.ts`, meta: "2 KB" })),
]

const Message = UiSchema.TaggedEnum({
	ChangedExpanded: { expanded: Schema.Array(Schema.String) },
	Selected: { id: Schema.String },
})

export const TreeViewWorstCase = Html.component({
	name: "TreeViewWorstCase",
	model: Schema.Struct({ expanded: Schema.Array(Schema.String), selected: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ expanded: [...deepIds, "docs", "remote"], selected: "ws" }),
	update: {
		ChangedExpanded: ($, { expanded }) => $.evolve({ expanded }),
		Selected: ($, { id }) => $.evolve({ selected: id }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.panel)).children(
			TreeView(h, {
				props: { label: "Files", nodes, expanded: model.expanded, selected: model.selected },
				onEmit: {
					RequestedExpanded: ({ expanded }) => Message.ChangedExpanded({ expanded }),
					RequestedSelect: ({ id }) => Message.Selected({ id }),
				},
			}),
		),
})

export const example = { title: "Worst case" }
