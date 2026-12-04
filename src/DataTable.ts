import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type Style, sx } from "./Sx.ts"
import { color, font, space, stroke } from "./tokens.stylex.ts"

// the table's end fades while more columns lie past it, and stops fading once scrolled there
const edgeFade = stylex.keyframes({ from: { maskPosition: "-32px 0" }, to: { maskPosition: "0 0" } })

const styles = stylex.create({
	viewport: {
		minInlineSize: 0,
		maxInlineSize: "100%",
		overflowX: "auto",
		maskImage: "linear-gradient(to right, black calc(100% - 32px), transparent)",
		maskSize: "calc(100% + 32px) 100%",
		maskRepeat: "no-repeat",
		maskPosition: "0 0",
		animationName: edgeFade,
		animationTimingFunction: "linear",
		animationFillMode: "both",
		animationTimeline: "scroll(self inline)",
	},
	table: { inlineSize: "100%", borderCollapse: "collapse", fontSize: font.base },
	caption: {
		textAlign: "start",
		color: color.muted,
		paddingBlock: space.sm,
		fontSize: font.sm,
	},
	cell: {
		paddingBlock: space.lg,
		paddingInline: space.lg,
		textAlign: "start",
		verticalAlign: "middle",
		overflowWrap: "anywhere",
		borderBlockEndWidth: stroke.hairline,
		borderBlockEndStyle: "solid",
		borderBlockEndColor: color.line,
		fontSize: font.sm,
	},
	heading: { paddingBlock: space.md, color: color.muted, fontSize: font.sm, fontWeight: 500 },
	rowHeading: { fontWeight: 500, color: color.fg },
	numeric: { textAlign: "end", fontVariantNumeric: "tabular-nums" },
	empty: { textAlign: "center", color: color.muted, paddingBlock: space.xxl },
})

interface Column<Row, M, R> {
	readonly key: string
	readonly heading: string
	readonly cell: (row: Row) => View.Input<M, R>
	readonly numeric?: boolean
	readonly rowHeader?: boolean
	readonly style?: Style
}

/** A native table for read-only collections. Compose row actions inside cells. */
export const DataTable = <M, Row, R = never>(
	h: Pick<Html.H<M>, "div" | "table" | "caption" | "thead" | "tbody" | "tr" | "th" | "td">,
	options: {
		/** a title above the table that names what it lists, read first by screen readers */
		readonly caption?: string
		/** the rows to show, in order */
		readonly rows: ReadonlyArray<Row>
		/** a stable id for each row, so rows keep their place when the list changes */
		readonly rowKey: (row: Row) => string
		/** at least one column: its header, its cell, and whether it heads the row */
		readonly columns: readonly [Column<Row, M, R>, ...ReadonlyArray<Column<Row, M, R>>]
		/** what the table says when there are no rows */
		readonly empty: string
	},
): View.WithRequirements<Html.H<M>["div"], NoInfer<R>> => h.div.attrs(sx(styles.viewport)).children(
	h.table.attrs(sx(styles.table)).children(
		options.caption === undefined ? null : h.caption.attrs(sx(styles.caption)).children(options.caption),
		h.thead.children(
			h.tr.children(options.columns.map(({ key, heading, numeric }) =>
				h.th.key(key).attrs({ scope: "col", ...sx(styles.cell, styles.heading, numeric && styles.numeric) })
					.children(heading),
			)),
		),
		h.tbody.children(
			options.rows.length === 0
				? h.tr.children(
					h.td.attrs({ colspan: String(options.columns.length), ...sx(styles.cell, styles.empty) })
						.children(options.empty),
				)
				: options.rows.map((row) =>
					h.tr.key(options.rowKey(row)).children(
						options.columns.map(({ key, cell, numeric, rowHeader, style }) =>
							rowHeader
								? h.th.key(key).attrs({
									scope: "row",
									...sx(styles.cell, styles.rowHeading, numeric && styles.numeric, style),
								}).children(cell(row))
								: h.td.key(key).attrs(sx(styles.cell, numeric && styles.numeric, style)).children(cell(row)),
						),
					),
				),
		),
	),
)
