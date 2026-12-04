import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "../../../Sx.ts"
import { color, corner, density, font, motion, space, stroke } from "../../../tokens.stylex.ts"

// The customers and organizations lists: a plain table whose first cell links to the record, on a
// page with a search. On a phone the table keeps its first column and the one that matters most,
// and the rest fold away rather than scroll sideways.

const narrow = "@container (max-width: 640px)"
export const directory = stylex.create({
	body: { width: "100%", maxWidth: 1120, marginInline: "auto", boxSizing: "border-box", paddingBlock: space.xl, paddingInline: { default: space.xl, [narrow]: space.md }, display: "grid", gap: space.lg },
	head: { display: "flex", alignItems: "end", justifyContent: "space-between", gap: space.md, flexWrap: "wrap" },
	title: { margin: 0, fontSize: font.xl, fontWeight: 600, letterSpacing: "-0.01em" },
	sub: { margin: 0, color: color.muted, fontSize: font.sm },
	search: { width: { default: "16rem", [narrow]: "100%" } },
	card: { borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel, overflow: "hidden" },
	table: { width: "100%", borderCollapse: "collapse", fontSize: font.sm, tableLayout: "auto" },
	th: { textAlign: "start", fontWeight: 500, color: color.muted, fontSize: font.xs, paddingBlock: space.sm, paddingInline: space.lg, whiteSpace: "nowrap",
		borderBottomWidth: stroke.hairline, borderBottomStyle: "solid", borderBottomColor: color.line, backgroundColor: color.raised },
	td: { textAlign: "start", fontWeight: 400, paddingBlock: space.sm, paddingInline: space.lg, borderBottomWidth: stroke.hairline, borderBottomStyle: "solid", borderBottomColor: color.line, verticalAlign: "middle", minWidth: 0 },
	row: { backgroundColor: { default: "transparent", "@media (hover: hover) and (pointer: fine)": { default: "transparent", ":hover": color.hover } },
		transitionProperty: "background-color", transitionDuration: motion.fast, transitionTimingFunction: motion.ease },
	end: { textAlign: "end", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" },
	optional: { display: { default: "table-cell", [narrow]: "none" } },
	link: { display: "flex", alignItems: "center", gap: space.md, minWidth: 0, minHeight: density.control, color: color.fg, fontWeight: 500, textDecoration: "none",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` }, borderRadius: `calc(${corner.control} - 2px)` },
	linkText: { display: "grid", minWidth: 0 },
	ellipsis: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "28ch" },
	quiet: { color: color.muted, fontWeight: 400, fontSize: font.xs },
	empty: { padding: space.xl },
})

export interface Column {
	readonly label: string
	/** numbers line up on the end side */
	readonly end?: boolean
	/** folds away on a phone */
	readonly optional?: boolean
}

export const DirectoryTable = <M>(h: Html.H<M>, options: {
	readonly label: string
	readonly columns: ReadonlyArray<Column>
	readonly rows: ReadonlyArray<{ readonly key: string; readonly cells: ReadonlyArray<View.Input<M, unknown>> }>
}) =>
	h.div.attrs(sx(directory.card)).children(h.table.attrs({ "aria-label": options.label, ...sx(directory.table) }).children(
		h.thead.children(h.tr.children(options.columns.map((c) =>
			h.th.key(c.label).attrs({ scope: "col", ...sx(directory.th, c.end === true && directory.end, c.optional === true && directory.optional) }).children(c.label)))),
		h.tbody.children(options.rows.map((row) => h.tr.key(row.key).attrs(sx(directory.row)).children(row.cells.map((cell, i) => {
			const c = options.columns[i]!
			return (i === 0 ? h.th.key(String(i)).attrs({ scope: "row", ...sx(directory.td, c.optional === true && directory.optional) }) : h.td.key(String(i)).attrs(sx(directory.td, c.end === true && directory.end, c.optional === true && directory.optional)))
				.children(cell as never)
		})))),
	))
