import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ScrollArea } from "../../../../src/ScrollArea.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	box: { inlineSize: "min(100%, 30rem)" },
	table: { borderCollapse: "collapse", fontSize: font.sm, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" },
	cell: { paddingBlock: space.sm, paddingInline: space.lg, textAlign: "end", borderBlockEndWidth: stroke.hairline, borderBlockEndStyle: "solid", borderBlockEndColor: color.line, color: color.fg },
	head: { color: color.muted, fontWeight: 500 },
	first: { textAlign: "start", position: "sticky", insetInlineStart: 0, backgroundColor: color.panel },
	frame: { borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel },
})

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const rows: ReadonlyArray<readonly [string, ReadonlyArray<number>]> = [
	["New customers", [212, 198, 240, 266, 251, 280, 302, 295, 318, 331, 347, 362]],
	["Churned", [31, 28, 35, 30, 26, 33, 29, 27, 31, 25, 24, 22]],
	["Net revenue ($k)", [84, 86, 91, 97, 99, 104, 111, 113, 119, 124, 131, 138]],
]

// a year of numbers in a narrow card: it scrolls sideways, the first column stays put
export const MonthlyNumbers = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.box, styles.frame)).children(
		ScrollArea(h, {
			label: "Monthly numbers, 2026",
			orientation: "horizontal",
			children: [
				h.table.attrs(sx(styles.table)).children(
					h.thead.children(h.tr.children(h.th.attrs({ scope: "col", ...sx(styles.cell, styles.head, styles.first) }).children("2026"), months.map((m) => h.th.key(m).attrs({ scope: "col", ...sx(styles.cell, styles.head) }).children(m)))),
					h.tbody.children(
						rows.map(([label, values]) =>
							h.tr.key(label).children(
								h.th.attrs({ scope: "row", ...sx(styles.cell, styles.head, styles.first) }).children(label),
								values.map((v, i) => h.td.key(String(i)).attrs(sx(styles.cell)).children(v.toLocaleString("en-US"))),
							)),
					),
				),
			],
		}),
	)

export const example = {
	title: "Sideways",
	description: "`orientation: \"horizontal\"` scrolls a wide table inside a narrow card; the edge fades where there's more.",
	order: 1,
}
