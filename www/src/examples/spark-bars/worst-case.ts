import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { ChartFormat } from "../../../../src/charts/Data.ts"
import { formatShort } from "../../../../src/charts/Format.ts"
import { SparkBars } from "../../../../src/charts/SparkBars.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	table: { inlineSize: "min(100%, 34rem)", borderCollapse: "collapse", fontSize: font.sm },
	th: { paddingBlock: space.sm, paddingInline: space.sm, textAlign: "start", fontSize: font.xs, fontWeight: 500, color: color.muted, borderBlockEndWidth: stroke.hairline, borderBlockEndStyle: "solid", borderBlockEndColor: color.line },
	rowHead: { paddingBlock: space.sm, paddingInline: space.sm, textAlign: "start", fontWeight: 400, overflowWrap: "anywhere", borderBlockEndWidth: stroke.hairline, borderBlockEndStyle: "solid", borderBlockEndColor: color.line },
	td: { paddingBlock: space.sm, paddingInline: space.sm, textAlign: "start", borderBlockEndWidth: stroke.hairline, borderBlockEndStyle: "solid", borderBlockEndColor: color.line },
	num: { paddingBlock: space.sm, paddingInline: space.sm, textAlign: "end", fontVariantNumeric: "tabular-nums", borderBlockEndWidth: stroke.hairline, borderBlockEndStyle: "solid", borderBlockEndColor: color.line },
	thNum: { paddingBlock: space.sm, paddingInline: space.sm, textAlign: "end", fontSize: font.xs, fontWeight: 500, color: color.muted, borderBlockEndWidth: stroke.hairline, borderBlockEndStyle: "solid", borderBlockEndColor: color.line },
})

const usd: ChartFormat = { style: "currency", currency: "USD" }

const rows: ReadonlyArray<{ readonly id: string; readonly name: string; readonly values: ReadonlyArray<number | null>; readonly format?: ChartFormat }> = [
	{ id: "none", name: "billing-worker", values: Array.from({ length: 14 }, () => null) },
	{ id: "zeros", name: "J", values: Array.from({ length: 14 }, () => 0) },
	{ id: "one", name: "search-indexer", values: [1_284] },
	{ id: "spike", name: "customer-escalations-notification-dispatcher-eu-west", values: [0, 1, 0, 0, 1_284, 0, 2, 0, 0, 1, 0, 0, 0, 1] },
	{ id: "refunds", name: "Refunds, net · 王秀英", values: [48_213_904, -12_400_000, 3_100_000, null, -880_000, 0, 9_000_000], format: usd },
	{ id: "year", name: "api-gateway, every day this year", values: Array.from({ length: 365 }, (_, i) => (i * 13) % 17) },
]

const total = (values: ReadonlyArray<number | null>) => values.reduce<number>((sum, v) => sum + (v ?? 0), 0)

// No data, all zeros, one period, one spike, money below zero with a gap, and a year of days.
export const SparkBarsWorstCase = <M>(h: Html.H<M>) =>
	h.table.attrs(sx(styles.table)).children(
		h.thead.children(
			h.tr.children(
				h.th.attrs({ scope: "col", ...sx(styles.th) }).children("Service"),
				h.th.attrs({ scope: "col", ...sx(styles.th) }).children("Each day"),
				h.th.attrs({ scope: "col", ...sx(styles.thNum) }).children("Total"),
			),
		),
		h.tbody.children(
			rows.map((row) =>
				h.tr.key(row.id).children(
					h.th.attrs({ scope: "row", dir: "auto", ...sx(styles.rowHead) }).children(row.name),
					h.td.attrs(sx(styles.td)).children(SparkBars(h, { label: `${row.name}, each day`, values: row.values, format: row.format })),
					h.td.attrs(sx(styles.num)).children(row.values.every((v) => v === null) ? "—" : formatShort(total(row.values), row.format)),
				)),
		),
	)

export const example = { title: "Worst case" }
