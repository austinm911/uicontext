import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { ChartFormat } from "../../../../src/charts/Data.ts"
import { formatDelta, formatShort, formatValue, tickFormatter } from "../../../../src/charts/Format.ts"
import { niceTicks } from "../../../../src/charts/Scale.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	table: { inlineSize: "min(100%, 40rem)", borderCollapse: "collapse", fontSize: font.sm },
	th: { textAlign: "start", fontWeight: 500, color: color.muted, paddingBlock: space.sm, paddingInline: space.md, borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	rowHead: { textAlign: "start", fontWeight: 500 },
	td: { paddingBlock: space.sm, paddingInline: space.md, borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line, fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" },
})

const rows: ReadonlyArray<{ readonly name: string; readonly value: number; readonly format: ChartFormat; readonly max: number }> = [
	{ name: "Revenue", value: 248_120.5, format: { style: "currency", currency: "USD" }, max: 260_000 },
	{ name: "Revenue in euros", value: 1_204_880, format: { style: "currency", currency: "EUR", digits: 0 }, max: 1_300_000 },
	{ name: "Seats", value: 1_284, format: { style: "number" }, max: 1_400 },
	{ name: "Requests", value: 48_213_904_117, format: { style: "compact" }, max: 50_000_000_000 },
	{ name: "Churn", value: 0.0214, format: { style: "percent" }, max: 0.03 },
	{ name: "p95 latency", value: 412.6, format: { style: "unit", unit: "millisecond", digits: 0 }, max: 500 },
	{ name: "Net change", value: -18_400, format: { style: "currency", currency: "USD", digits: 0 }, max: 20_000 },
]

// The same value in full (tooltips and tables), short (stats and labels), as a change, and the axis
// it would sit on.
export const Formats = <M>(h: Html.H<M>) =>
	h.table.attrs(sx(styles.table)).children(
		h.thead.children(h.tr.children(...["Measure", "In full", "Short", "Change", "Axis"].map((c) => h.th.key(c).attrs({ scope: "col", ...sx(styles.th) }).children(c)))),
		h.tbody.children(...rows.map((row) => {
			const ticks = niceTicks(Math.min(0, row.value), row.max, 4)
			return h.tr.key(row.name).children(
				h.th.attrs({ scope: "row", ...sx(styles.td, styles.rowHead) }).children(row.name),
				h.td.attrs(sx(styles.td)).children(formatValue(row.value, row.format)),
				h.td.attrs(sx(styles.td)).children(formatShort(row.value, row.format)),
				h.td.attrs(sx(styles.td)).children(formatDelta(row.value / row.max - 0.9)),
				h.td.attrs(sx(styles.td)).children(ticks.values.map(tickFormatter(ticks.values, row.format)).join(" · ")),
			)
		})),
	)

export const example = { title: "Formats", description: "Every value goes through Intl, so another locale gets its own digits and symbols." }
