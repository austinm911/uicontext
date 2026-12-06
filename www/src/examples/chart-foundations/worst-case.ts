import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { ChartFormat } from "../../../../src/charts/Data.ts"
import { formatDelta, formatShort, formatValue, tickFormatter } from "../../../../src/charts/Format.ts"
import { niceTicks } from "../../../../src/charts/Scale.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	table: { inlineSize: "min(100%, 44rem)", borderCollapse: "collapse", fontSize: font.sm },
	th: { textAlign: "start", fontWeight: 500, color: color.muted, paddingBlock: space.sm, paddingInline: space.md, borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	rowHead: { textAlign: "start", fontWeight: 500, paddingBlock: space.sm, paddingInline: space.md, borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line, overflowWrap: "anywhere" },
	td: { paddingBlock: space.sm, paddingInline: space.md, borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line, fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" },
})

interface Row {
	readonly name: string
	readonly value: number | null
	readonly format: ChartFormat
	readonly min: number
	readonly max: number
	readonly locale?: string
}

// values that strain a format: missing, zero, billions, below zero, a sliver of a percent, a currency
// without cents, and locales with their own digits and separators
const rows: ReadonlyArray<Row> = [
	{ name: "No reading yet", value: null, format: { style: "number" }, min: 0, max: 10 },
	{ name: "Zero", value: 0, format: { style: "currency", currency: "USD" }, min: 0, max: 0 },
	{ name: "Requests served since launch", value: 48_213_904_117, format: { style: "compact" }, min: 0, max: 50_000_000_000 },
	{ name: "Net revenue, worst quarter", value: -12_400_000_000, format: { style: "currency", currency: "USD", digits: 0 }, min: -12_400_000_000, max: 48_213_904_117 },
	{ name: "Error rate", value: 0.000_04, format: { style: "percent", digits: 3 }, min: 0, max: 0.0001 },
	{ name: "売上高", value: 1_284_000_000, format: { style: "currency", currency: "JPY" }, min: 0, max: 1_500_000_000, locale: "ja-JP" },
	{ name: "الإيرادات", value: 9_876_543.21, format: { style: "currency", currency: "EGP" }, min: 0, max: 10_000_000, locale: "ar-EG" },
	{ name: "Benachrichtigungseinstellungen", value: 1_284.5, format: { style: "unit", unit: "gigabyte" }, min: 0, max: 1_300, locale: "de-DE" },
]

// The formats fed the worst values: every cell still reads, and a missing value reads "—".
export const FormatsWorstCase = <M>(h: Html.H<M>) =>
	h.table.attrs(sx(styles.table)).children(
		h.thead.children(h.tr.children(...["Measure", "In full", "Short", "Change", "Axis"].map((c) => h.th.key(c).attrs({ scope: "col", ...sx(styles.th) }).children(c)))),
		h.tbody.children(...rows.map((row) => {
			const ticks = niceTicks(Math.min(0, row.min), row.max, 4)
			return h.tr.key(row.name).children(
				h.th.attrs({ scope: "row", dir: "auto", ...sx(styles.rowHead) }).children(row.name),
				h.td.attrs(sx(styles.td)).children(formatValue(row.value, row.format, row.locale)),
				h.td.attrs(sx(styles.td)).children(formatShort(row.value, row.format, row.locale)),
				h.td.attrs(sx(styles.td)).children(row.value === null || row.max === 0 ? "—" : formatDelta(row.value / row.max - 0.9, undefined, row.locale)),
				h.td.attrs(sx(styles.td)).children(ticks.values.map(tickFormatter(ticks.values, row.format, row.locale)).join(" · ")),
			)
		})),
	)

export const example = { title: "Worst case" }
