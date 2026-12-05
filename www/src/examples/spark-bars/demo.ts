import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { SparkBars } from "../../../../src/charts/SparkBars.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	table: { inlineSize: "min(100%, 34rem)", borderCollapse: "collapse", fontSize: font.sm },
	th: { paddingBlock: space.sm, paddingInline: space.sm, textAlign: "start", fontSize: font.xs, fontWeight: 500, color: color.muted, borderBlockEndWidth: stroke.hairline, borderBlockEndStyle: "solid", borderBlockEndColor: color.line },
	td: { paddingBlock: space.sm, paddingInline: space.sm, textAlign: "start", borderBlockEndWidth: stroke.hairline, borderBlockEndStyle: "solid", borderBlockEndColor: color.line },
	num: { textAlign: "end", fontVariantNumeric: "tabular-nums" },
	failed: { color: color.danger },
})

const services = [
	{ name: "api-gateway", deploys: [3, 5, 2, 0, 0, 4, 6, 3, 7, 2, 0, 0, 5, 4], failed: 1 },
	{ name: "billing-worker", deploys: [1, 0, 0, 1, 0, 0, 0, 2, 0, 1, 0, 0, 0, 1], failed: 0 },
	{ name: "search-indexer", deploys: [0, 2, 4, 3, 0, 0, 1, 9, 12, 6, 0, 0, 3, 2], failed: 3 },
]

// deploys a day for two weeks, one row per service; today's column is the dark one
export const DeployTable = <M>(h: Html.H<M>) =>
	h.table.attrs(sx(styles.table)).children(
		h.thead.children(
			h.tr.children(
				h.th.attrs({ scope: "col", ...sx(styles.th) }).children("Service"),
				h.th.attrs({ scope: "col", ...sx(styles.th) }).children("Last 14 days"),
				h.th.attrs({ scope: "col", ...sx(styles.th, styles.num) }).children("Deploys"),
				h.th.attrs({ scope: "col", ...sx(styles.th, styles.num) }).children("Failed"),
			),
		),
		h.tbody.children(
			services.map((s) =>
				h.tr.key(s.name).children(
					h.th.attrs({ scope: "row", ...sx(styles.td) }).children(s.name),
					h.td.attrs(sx(styles.td)).children(SparkBars(h, { label: `${s.name} deploys a day, last 14 days`, values: s.deploys })),
					h.td.attrs(sx(styles.td, styles.num)).children(String(s.deploys.reduce((a, b) => a + b, 0))),
					h.td.attrs(sx(styles.td, styles.num, s.failed > 0 && styles.failed)).children(String(s.failed)),
				)),
		),
	)

export const example = { title: "In a table" }
