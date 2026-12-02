import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Attribution } from "../../../../src/kit/Attribution.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { ada, ben, scout } from "../_shared/team.ts"

// In a dense table, only the mark shows; its full sentence is the accessible name and the tooltip.

const styles = stylex.create({
	table: { borderCollapse: "collapse", fontSize: font.sm, color: color.fg, inlineSize: "min(100%, 28rem)" },
	cell: { paddingBlock: space.sm, paddingInline: space.md, borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line, textAlign: "start" },
	value: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.sm },
	head: { color: color.muted, fontWeight: 500 },
})

const rows = [
	{ field: "Status", value: "In Review", by: { action: "Changed", actor: ben } },
	{ field: "Summary", value: "Retries reuse the key", by: { action: "Written", actor: scout, onBehalfOf: ada } },
	{ field: "Owner", value: "Mira Patel", by: { action: "Assigned", actor: ada } },
]

export const FieldSources = <M>(h: Html.H<M>) =>
	h.table.attrs(sx(styles.table)).children(
		h.thead.children(
			h.tr.children(h.th.attrs(sx(styles.cell, styles.head)).children("Field"), h.th.attrs(sx(styles.cell, styles.head)).children("Value")),
		),
		h.tbody.children(
			...rows.map((row) =>
				h.tr.key(row.field).children(
					h.td.attrs(sx(styles.cell)).children(row.field),
					h.td.attrs(sx(styles.cell)).children(h.span.attrs(sx(styles.value)).children(row.value, Attribution(h, { ...row.by, compact: true }))),
				),
			),
		),
	)

export const example = {
	title: "Compact",
	description: "`compact: true` draws only the actor's mark: a letter for a person, ✦ for an agent.",
	order: 1,
}
