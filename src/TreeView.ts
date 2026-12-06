import { Component, UiSchema } from "effect/ui"
import { Html, HtmlCommand } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { direction, inlineKey, mirrorInRtl } from "./Direction.ts"
import { Glyph, GlyphView } from "./Glyph.ts"
import { sx } from "./Sx.ts"
import { color, corner, density, font, motion, space } from "./tokens.stylex.ts"
import { iconStroke } from "./IconStroke.ts"
import { labels, localeSource } from "./Locale.ts"
import { treeViewLabels } from "./locale/en/treeView.ts"

const { t } = labels(treeViewLabels)

// TreeView: nested items you open and close: a repository's folders, a drive, a product catalog's
// categories, an org's teams. Rows are given flat, each naming its parent, so the tree comes straight
// from a table or an API page:
//
//   TreeView(h, { props: { label: "Files", nodes, expanded: model.open, selected: model.file },
//     onEmit: { RequestedExpanded: ({ expanded }) => Msg.Opened({ expanded }), RequestedSelect: ({ id }) => Msg.Picked({ id }) } })
//
// The keys are a tree's: Up and Down move, Right opens a folder or steps into it, Left closes it or
// steps out to its parent (both follow reading direction), Home and End jump, Enter or Space selects,
// * opens every folder beside the focused one, and typing jumps to the next row that starts with it.
// Only one row is a Tab stop. A folder whose children aren't loaded yet sets `hasChildren`; opening it
// asks for them and shows a loading row until they come.

export const TreeNode = Schema.Struct({
	id: Schema.String,
	/** the folder it sits in, or null at the top */
	parent: Schema.NullOr(Schema.String),
	label: Schema.String,
	/** a mark before the label; folders and files get a folder and a page by default */
	glyph: Schema.optional(Glyph),
	/** quiet text at the end of the row: a size, a count, a status */
	meta: Schema.optional(Schema.String),
	/** has children not loaded yet: it shows a chevron, and opening it asks for them */
	hasChildren: Schema.optional(Schema.Boolean),
	disabled: Schema.optional(Schema.Boolean),
})
export type TreeNode = typeof TreeNode.Type

export const TreeViewProps = Schema.Struct({
	/** What the tree holds, for screen readers: "Files", "Categories". */
	label: Schema.String,
	/** Every row, flat, in order among its siblings. */
	nodes: Schema.Array(TreeNode),
	/** The open folders. The caller keeps them and stores what `RequestedExpanded` asks for. */
	expanded: Schema.Array(Schema.String),
	/** The selected row, or null. The caller keeps it. */
	selected: Schema.NullOr(Schema.String),
	/** Draw no folder and page marks: a tree of plain words. */
	plain: Schema.optional(Schema.Boolean),
})
export type TreeViewProps = typeof TreeViewProps.Type

export const TreeViewEvents = UiSchema.TaggedEnum({
	/** The open folders asked for: store them and pass them back as `expanded`. */
	RequestedExpanded: { expanded: Schema.Array(Schema.String) },
	/** A row was picked with a click, Enter or Space. */
	RequestedSelect: { id: Schema.String },
})

export const TreeViewMessage = UiSchema.TaggedEnum({
	ClickedRow: { id: Schema.String },
	FocusedRow: { id: Schema.String },
	PressedKey: { id: Schema.String, key: Schema.String },
})

/** One drawn row: the node, how deep it sits, where it is among its siblings, and its folder state. */
export interface TreeRow {
	readonly node: TreeNode
	readonly level: number
	readonly position: number
	readonly siblings: number
	/** null for a leaf */
	readonly open: boolean | null
	/** open, with children still to come */
	readonly loading: boolean
}

const childrenOf = (nodes: ReadonlyArray<TreeNode>) => {
	const index = new Map<string | null, Array<TreeNode>>()
	for (const node of nodes) {
		const list = index.get(node.parent) ?? []
		list.push(node)
		index.set(node.parent, list)
	}
	return index
}

/** The rows shown for `expanded`, in order: each open folder's children under it. */
export const visibleRows = (nodes: ReadonlyArray<TreeNode>, expanded: ReadonlyArray<string>): ReadonlyArray<TreeRow> => {
	const index = childrenOf(nodes)
	const open = new Set(expanded)
	const out: Array<TreeRow> = []
	const walk = (parent: string | null, level: number, seen: ReadonlySet<string>) => {
		const kids = index.get(parent) ?? []
		kids.forEach((node, i) => {
			// a node listed as its own ancestor would loop forever: draw it once, as a leaf
			if (seen.has(node.id)) return
			const hasKids = (index.get(node.id)?.length ?? 0) > 0
			const folder = hasKids || node.hasChildren === true
			const isOpen = folder && open.has(node.id)
			out.push({ node, level, position: i + 1, siblings: kids.length, open: folder ? isOpen : null, loading: isOpen && !hasKids })
			if (isOpen && hasKids) walk(node.id, level + 1, new Set([...seen, node.id]))
		})
	}
	walk(null, 1, new Set())
	return out
}

/** Where a key moves focus, and what it asks for, from the row `id`. Left and Right are in reading order. */
export const treeKey = (
	rows: ReadonlyArray<TreeRow>,
	expanded: ReadonlyArray<string>,
	id: string,
	key: string,
	typed = "",
): { readonly focus?: string; readonly expanded?: ReadonlyArray<string>; readonly select?: string; readonly typed?: string } => {
	const at = rows.findIndex((r) => r.node.id === id)
	const row = rows[at]
	if (row === undefined) return {}
	const enabled = (r: TreeRow | undefined) => r !== undefined && r.node.disabled !== true
	switch (key) {
		case "ArrowDown":
			return { focus: rows.slice(at + 1).find(enabled)?.node.id ?? id }
		case "ArrowUp":
			return { focus: rows.slice(0, at).findLast(enabled)?.node.id ?? id }
		case "Home":
			return { focus: rows.find(enabled)?.node.id ?? id }
		case "End":
			return { focus: rows.findLast(enabled)?.node.id ?? id }
		case "ArrowRight":
			if (row.open === false) return { expanded: [...expanded, id] }
			if (row.open === true && rows[at + 1]?.level === row.level + 1) return { focus: rows[at + 1]!.node.id }
			return {}
		case "ArrowLeft":
			if (row.open === true) return { expanded: expanded.filter((e) => e !== id) }
			return row.node.parent === null ? {} : { focus: row.node.parent }
		case "Enter":
		case " ":
			return row.node.disabled === true ? {} : { select: id }
		case "*": {
			const closed = rows.filter((r) => r.node.parent === row.node.parent && r.open === false).map((r) => r.node.id)
			return closed.length === 0 ? {} : { expanded: [...expanded, ...closed] }
		}
		default: {
			if (key.length !== 1 || key === " ") return {}
			// typeahead: the next row that starts with what's been typed, then with this letter alone
			const after = [...rows.slice(at + 1), ...rows.slice(0, at + 1)].filter(enabled)
			const find = (prefix: string) => after.find((r) => r.node.label.toLowerCase().startsWith(prefix))
			const longer = typed + key.toLowerCase()
			const hit = find(longer) ?? find(key.toLowerCase())
			return hit === undefined ? { typed: "" } : { focus: hit.node.id, typed: find(longer) === undefined ? key.toLowerCase() : longer }
		}
	}
}

const styles = stylex.create({
	tree: { margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 1, minInlineSize: 0 },
	row: {
		display: "flex",
		alignItems: "center",
		gap: space.sm,
		minInlineSize: 0,
		blockSize: { default: `calc(${density.control} - 4px)`, "@media (pointer: coarse)": 44 },
		paddingInlineEnd: space.sm,
		borderRadius: `calc(${corner.control} - 2px)`,
		fontSize: font.base,
		color: color.fg,
		cursor: "default",
		userSelect: "none",
		WebkitTapHighlightColor: "transparent",
		backgroundColor: {
			default: "transparent",
			":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover },
			":is([aria-selected=true])": color.selected,
		},
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		outlineOffset: -2,
	},
	disabled: { color: color.faint, cursor: "not-allowed" },
	chevron: {
		display: "inline-flex",
		alignItems: "center",
		justifyContent: "center",
		flexShrink: 0,
		inlineSize: 16,
		blockSize: 16,
		color: color.muted,
	},
	chevronIcon: {
		inlineSize: 12,
		blockSize: 12,
		transform: { default: "rotate(0deg)", ":is([aria-expanded=true] > * > *)": "rotate(90deg)" },
		transitionProperty: "transform",
		transitionDuration: motion.fast,
		transitionTimingFunction: motion.easeOut,
	},
	icon: { display: "inline-flex", flexShrink: 0, color: color.muted },
	// sized to its text, so a name in another script keeps its own direction at the row's start
	label: { minInlineSize: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	spacer: { flexGrow: 1 },
	meta: { flexShrink: 0, fontSize: font.sm, color: color.muted, fontVariantNumeric: "tabular-nums" },
	loading: { blockSize: `calc(${density.control} - 4px)`, display: "flex", alignItems: "center", fontSize: font.sm, color: color.muted },
	empty: { paddingBlock: space.md, paddingInline: space.sm, fontSize: font.sm, color: color.muted },
})

/** Each level steps in by the chevron's width, plus a little. */
const values = stylex.create({ indent: (padding: string) => ({ paddingInlineStart: padding }) })

const indent = (level: number) => values.indent(`${4 + (level - 1) * 18}px`)

const Row = Html.ref("TreeView.row", "li")
const silent = () => Component.noop

const FolderIcon = <M>(h: Html.H<M>, open: boolean) =>
	h.svg.attrs({ width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" }).children(
		h.path.attrs({
			d: open ? "M2 4.5V12a1 1 0 0 0 1 1h9.6a1 1 0 0 0 .95-.7L15 7.5H5.2a1 1 0 0 0-.95.7L2.5 13M2 4.5a1 1 0 0 1 1-1h3l1.5 1.5H12a1 1 0 0 1 1 1v1.5" : "M2 4.5a1 1 0 0 1 1-1h3l1.5 1.5H13a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z",
			stroke: "currentColor",
			"stroke-width": "1.5",
			"stroke-linejoin": "round",
			...sx(iconStroke.w150),
		}),
	)

const FileIcon = <M>(h: Html.H<M>) =>
	h.svg.attrs({ width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" }).children(
		h.path.attrs({ d: "M4 2h5l3 3v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM9 2v3h3", stroke: "currentColor", "stroke-width": "1.5", "stroke-linejoin": "round", ...sx(iconStroke.w150) }),
	)

/**
 * One row, built again only when what it shows changes: `h.lazy` compares these arguments, so moving
 * focus through thousands of rows patches the two that changed rather than every row.
 */
const treeRow = (
	h: Html.H<typeof TreeViewMessage.Type>,
	node: TreeNode,
	level: number,
	position: number,
	siblings: number,
	open: boolean | null,
	loading: boolean,
	selected: boolean,
	stop: boolean,
	plain: boolean,
) =>
	h.li
		.key(node.id)
		.ref(Row.at(node.id))
		.attrs({
			role: "treeitem",
			"aria-level": String(level),
			"aria-setsize": String(siblings),
			"aria-posinset": String(position),
			"aria-expanded": open === null ? undefined : open ? "true" : "false",
			"aria-selected": selected ? "true" : "false",
			"aria-disabled": node.disabled === true ? "true" : undefined,
			"aria-busy": loading ? "true" : undefined,
			tabindex: stop ? "0" : "-1",
			...sx(styles.row, node.disabled && styles.disabled, indent(level)),
		})
		.on("click", TreeViewMessage.ClickedRow({ id: node.id }))
		.on("focus", TreeViewMessage.FocusedRow({ id: node.id }))
		.on("keydown", ({ key, ctrl, meta, alt }) => {
			if (ctrl || meta || alt || key === "Tab" || key === "Escape") return undefined
			return TreeViewMessage.PressedKey({ id: node.id, key })
		}, { preventDefault: true })
		.children(
			open === null
				? h.span.attrs({ "aria-hidden": "true", ...sx(styles.chevron) })
				: h.span
						.attrs({ "aria-hidden": "true", ...sx(styles.chevron) })
						.children(
							h.svg.attrs({ viewBox: "0 0 12 12", fill: "none", ...sx(styles.chevronIcon, mirrorInRtl) }).children(
								h.path.attrs({ d: "M4.5 2.5L8 6l-3.5 3.5", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round", "stroke-linejoin": "round", ...sx(iconStroke.w150) }),
							),
						),
			plain
				? null
				: h.span.attrs({ "aria-hidden": "true", ...sx(styles.icon) }).children(
						node.glyph !== undefined ? GlyphView(h, node.glyph) : open === null ? FileIcon(h) : FolderIcon(h, open),
					),
			h.span.attrs({ title: node.label, dir: "auto", ...sx(styles.label) }).children(node.label),
			h.span.attrs({ "aria-hidden": "true", ...sx(styles.spacer) }),
			node.meta === undefined ? null : h.span.attrs({ dir: "auto", ...sx(styles.meta) }).children(node.meta),
		)

export const TreeView = Html.component({
	name: "TreeView",
	props: TreeViewProps,
	model: Schema.Struct({ focus: Schema.NullOr(Schema.String), typed: Schema.String }),
	message: TreeViewMessage,
	events: TreeViewEvents,
	reads: { locale: localeSource, direction },
}).make({
	init: () => ({ focus: null, typed: "" }),
	update: {
		// a click selects the row, and opens or closes a folder
		ClickedRow: ($, { id }) => {
			const node = $.props.nodes.find((n) => n.id === id)
			if (node === undefined || node.disabled === true) return $.model
			const row = visibleRows($.props.nodes, $.props.expanded).find((r) => r.node.id === id)
			const step = $.evolve({ focus: id }).emit(TreeViewEvents.RequestedSelect({ id }))
			if (row === undefined || row.open === null) return step
			return step.emit(TreeViewEvents.RequestedExpanded({ expanded: row.open ? $.props.expanded.filter((e) => e !== id) : [...$.props.expanded, id] }))
		},
		FocusedRow: ($, { id }) => ($.model.focus === id ? $.model : $.evolve({ focus: id })),
		PressedKey: ($, { id, key }) => {
			const rows = visibleRows($.props.nodes, $.props.expanded)
			const result = treeKey(rows, $.props.expanded, id, inlineKey(key, $.reads.direction), $.model.typed)
			let step = $.evolve({ typed: result.typed ?? "", focus: result.focus ?? $.model.focus })
			if (result.focus !== undefined && result.focus !== id) step = step.run(HtmlCommand.focus(Row.at(result.focus), silent))
			if (result.expanded !== undefined) step = step.emit(TreeViewEvents.RequestedExpanded({ expanded: result.expanded }))
			if (result.select !== undefined) step = step.emit(TreeViewEvents.RequestedSelect({ id: result.select }))
			return step
		},
	},
	view: (h, model) => {
		const props = h.props
		const rows = visibleRows(props.nodes, props.expanded)
		// the Tab stop: the row last focused, else the selected one, else the first
		const stop = rows.find((r) => r.node.id === model.focus)?.node.id ?? rows.find((r) => r.node.id === props.selected)?.node.id ?? rows.find((r) => r.node.disabled !== true)?.node.id
		if (rows.length === 0) return h.p.attrs(sx(styles.empty)).children(t(h, "treeView.nothingHereYet"))
		return h.ul.attrs({ role: "tree", "aria-label": props.label, ...sx(styles.tree) }).children(
			rows.flatMap((row) => {
				const { node } = row
				const item = h.lazy(treeRow, node, row.level, row.position, row.siblings, row.open, row.loading, node.id === props.selected, node.id === stop, props.plain === true)
				return row.loading
					? [item, h.li.key(`${node.id}:loading`).attrs({ role: "none", "aria-live": "polite", ...sx(styles.loading, indent(row.level + 1)) }).children(t(h, "treeView.loading"))]
					: [item]
			}),
		)
	},
})
