import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { PersonLabel } from "../../../../src/PersonLabel.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { inlineSize: "min(100%, 34rem)" },
	table: { inlineSize: "100%", tableLayout: "fixed", borderCollapse: "collapse", fontSize: font.sm },
	th: { paddingBlock: space.sm, paddingInline: space.sm, textAlign: "start", fontSize: font.xs, fontWeight: 500, color: color.muted, borderBlockEndWidth: stroke.hairline, borderBlockEndStyle: "solid", borderBlockEndColor: color.line },
	td: { paddingBlock: space.sm, paddingInline: space.sm, borderBlockEndWidth: stroke.hairline, borderBlockEndStyle: "solid", borderBlockEndColor: color.line },
	num: { inlineSize: "8.5rem", textAlign: "end", fontVariantNumeric: "tabular-nums", color: color.muted, whiteSpace: "nowrap" },
	head: { marginBlockEnd: space.lg },
})

const reps = [
	{ id: "pr", name: "Priya Raman", meta: "Mid-market · London", deals: "$412,000" },
	{ id: "tg", name: "Tomás García", meta: "Enterprise · Madrid", deals: "$1,280,500" },
	{ id: "wc", name: "Wei Chen", meta: "SMB · Singapore", deals: "$96,300" },
]

// `lg` heads a profile; `sm` fits a table cell, cut off with an ellipsis when the column is narrow
export const SalesTeam = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		h.div.attrs(sx(styles.head)).children(PersonLabel(h, { person: { id: "ln", name: "Lena Fischer", presence: "away" }, meta: "VP Sales · Berlin", size: "lg" })),
		h.table.attrs(sx(styles.table)).children(
			h.thead.children(h.tr.children(h.th.attrs({ scope: "col", ...sx(styles.th) }).children("Rep"), h.th.attrs({ scope: "col", ...sx(styles.th, styles.num) }).children("Open pipeline"))),
			h.tbody.children(
				reps.map((rep) =>
					h.tr.key(rep.id).children(
						h.td.attrs(sx(styles.td)).children(PersonLabel(h, { person: { id: rep.id, name: rep.name }, meta: rep.meta, size: "sm" })),
						h.td.attrs(sx(styles.td, styles.num)).children(rep.deals),
					)),
			),
		),
	)

export const example = { title: "Sizes", description: "`lg` heads a profile, `sm` fits a table cell and cuts off rather than wraps.", order: 1 }
