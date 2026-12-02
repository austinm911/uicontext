import type { View } from "@effect/ui"
import { CopyButton } from "./clipboard.ts"
import { shortId } from "./format.ts"
import type { Html } from "@effect/ui/html"
import { chipStyles } from "./chip-styles.ts"
import type { Tone } from "./chip-styles.ts"
import { headerStyles } from "./header-styles.ts"
import { ui } from "./layout-styles.ts"
import { PageHeader as PageHeaderLayout, type PageHeaderOptions } from "./page-header.ts"
import { sx } from "./sx.ts"
import type { Style } from "./sx.ts"
import { tableStyles } from "./table-styles.ts"

export const Chip = <M>(h: Html.H<M>, label: string, tone: Tone = "neutral", live = false) =>
	h.span
		.attrs(sx(chipStyles.root, chipStyles[tone]))
		.children(live ? h.span.attrs(sx(chipStyles.dot)) : null, label)

export const PageHeader = <
	M,
	A extends View.Children<M> = readonly [],
	B extends View.Children<M> = readonly [],
	D extends View.Children<M> = readonly [],
>(
	h: Html.H<M>,
	{ id, ...options }: PageHeaderOptions<A, B, D> & {
		/** the record's id, shown short under the title with a button that copies it in full */
		readonly id?: string
	},
) =>
	PageHeaderLayout(h, {
		...options,
		details:
			id === undefined
				? undefined
				: h.p.attrs({ title: id, ...sx(headerStyles.id, ui.codeMuted) }).children(
						shortId(id),
						CopyButton(h, { key: id, props: { value: id, label: "Copy ID" } }),
					),
	})

export const DescriptionList = <M, C extends View.Children<M>>(h: Html.H<M>, children: C) =>
	h.dl.attrs(sx(headerStyles.facts, ui.body)).children(children)

export const Description = <M, C extends View.Children<M>>(
	h: Html.H<M>,
	label: string,
	children: C,
) =>
	[
		h.dt.attrs(sx(ui.muted, headerStyles.term)).children(label),
		h.dd.attrs(sx(headerStyles.value)).children(children),
	] as const

interface Column<Row, M> {
	readonly key: string
	readonly heading: string
	readonly cell: (row: Row) => View.Input<M>
	readonly style?: Style
}

export const DataTable = <M, Row>(
	h: Html.H<M>,
	options: {
		/** the rows to show, in order */
		readonly rows: ReadonlyArray<Row>
		/** a stable key for each row */
		readonly rowKey: (row: Row) => string
		/** each column's key, heading, cell and optional style */
		readonly columns: ReadonlyArray<Column<Row, M>>
		/** what the table says when there are no rows */
		readonly empty: string
		/** what the table lists, read as its name: "Recent runs" */
		readonly label?: string
	},
) =>
	h.div.attrs(sx(tableStyles.viewport)).children(
		h.table.attrs({ "aria-label": options.label, ...sx(tableStyles.table) }).children(
			h.thead.children(
				h.tr.attrs(sx(tableStyles.row)).children(
					options.columns.map(({ key, heading }) =>
						h.th
							.key(key)
							.attrs({ scope: "col", ...sx(tableStyles.heading) })
							.children(heading),
					),
				),
			),
			h.tbody.children(
				options.rows.length === 0
					? h.tr.children(
							h.td
								.attrs({
									colspan: String(options.columns.length),
									...sx(tableStyles.cell, tableStyles.empty),
								})
								.children(options.empty),
						)
					: options.rows.map((row) =>
							h.tr
								.key(options.rowKey(row))
								.attrs(sx(tableStyles.row, tableStyles.bodyRow))
								.children(
									options.columns.map(({ key, cell, style }) =>
										h.td.key(key).attrs(sx(tableStyles.cell, style)).children(cell(row)),
									),
								),
						),
			),
		),
	)
