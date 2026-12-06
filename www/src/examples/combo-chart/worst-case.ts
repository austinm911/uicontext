import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Chart } from "../../../../src/charts/Chart.ts"
import type { ChartSeries } from "../../../../src/charts/Data.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	cases: { display: "grid", gap: space.xl, inlineSize: "100%" },
	case: { display: "grid", gap: space.sm, minInlineSize: 0 },
	label: { margin: 0, color: color.muted, fontSize: font.sm },
})

const quarters = ["Q1 2026", "Q2 2026", "Q3 2026", "Q4 2026"]

// revenue in billions that dips below zero, against customers in the millions with a missing quarter
const huge: ReadonlyArray<ChartSeries> = [
	{ id: "revenue", label: "Net revenue after refunds, chargebacks and credits", mark: "bar", format: { style: "currency", currency: "USD", digits: 0 }, points: quarters.map((x, i) => ({ x, y: [48_213_904_117, -12_400_000_000, 3_100_000_000, 0][i] ?? 0 })) },
	{ id: "customers", label: "Paying customers on the legacy annual enterprise agreement", mark: "line", axis: "end", format: { style: "number" }, points: quarters.map((x, i) => ({ x, y: [1_284_000, null, 1_310_442, 1][i] ?? null })) },
]

const one: ReadonlyArray<ChartSeries> = [
	{ id: "revenue", label: "Revenue", mark: "bar", points: [{ x: "Q1 2026", y: 1 }] },
	{ id: "customers", label: "王秀英", mark: "line", axis: "end", points: [{ x: "Q1 2026", y: 0 }] },
]

const nothing: ReadonlyArray<ChartSeries> = [
	{ id: "revenue", label: "Revenue", mark: "bar", points: [] },
	{ id: "customers", label: "Paying customers", mark: "line", axis: "end", points: [] },
]

// Billions below zero against millions with a gap, a single quarter, and nothing.
export const ComboChartWorstCase = <M>(h: Html.H<M>) => {
	const item = (key: string, label: string, chart: View.Content<M>) =>
		h.section.key(key).attrs(sx(styles.case)).children(h.p.attrs(sx(styles.label)).children(label), chart)
	return h.div.attrs(sx(styles.cases)).children(
		item("huge", "Billions below zero, millions with a gap", Chart(h, { key: "huge", props: { type: "combo", label: "Quarterly revenue and paying customers", series: huge, x: { kind: "category", label: "Quarter" }, format: { style: "currency", currency: "USD", digits: 0 }, endFormat: { style: "number" }, zero: false } })),
		item("one", "One quarter", Chart(h, { key: "one", props: { type: "combo", label: "Revenue and customers, first quarter", series: one, x: { kind: "category" } } })),
		item("nothing", "Nothing yet", Chart(h, { key: "nothing", props: { type: "combo", label: "Revenue and customers", series: nothing, x: { kind: "category" }, empty: "No revenue in this period." } })),
	)
}

export const example = { title: "Worst case" }
