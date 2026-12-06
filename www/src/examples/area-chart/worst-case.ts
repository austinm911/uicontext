import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Chart } from "../../../../src/charts/Chart.ts"
import type { ChartSeries } from "../../../../src/charts/Data.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { gapsAndOnePoint, nothing, zeros } from "../_shared/chart-worst-case.ts"

const styles = stylex.create({
	cases: { display: "grid", gap: space.xl, inlineSize: "100%" },
	case: { display: "grid", gap: space.sm, minInlineSize: 0 },
	label: { margin: 0, color: color.muted, fontSize: font.sm },
})

const months = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, "0")}-01`)

// one source dwarfs the rest, one is always zero, one starts late, and the names run long
const sources: ReadonlyArray<ChartSeries> = [
	{ id: "enterprise", label: "Customers on the legacy annual enterprise agreement", points: months.map((x, i) => ({ x, y: 48_213_904 + i * 1_284_000 })) },
	{ id: "team", label: "王秀英", points: months.map((x, i) => ({ x, y: 1_284 + i * 12 })) },
	{ id: "monthly", label: "الاشتراكات الشهرية", points: months.map((x, i) => ({ x, y: i < 8 ? null : 940_000 * (i - 7) })) },
	{ id: "fox", label: "🦊 Fox", points: months.map((x) => ({ x, y: 0 })) },
	{ id: "j", label: "J", points: months.map((x) => ({ x, y: 1 })) },
]

// A stack where one source is millions of times the smallest, the same as shares, gaps, zeros and nothing.
export const AreaChartWorstCase = <M>(h: Html.H<M>) => {
	const item = (key: string, label: string, chart: View.Content<M>) =>
		h.section.key(key).attrs(sx(styles.case)).children(h.p.attrs(sx(styles.label)).children(label), chart)
	return h.div.attrs(sx(styles.cases)).children(
		item("stacked", "One source dwarfs the rest", Chart(h, { key: "stacked", props: { type: "area", stacked: "stacked", label: "Recurring revenue by source", series: sources, x: { kind: "time", unit: "month" }, format: { style: "currency", currency: "USD", digits: 0 } } })),
		item("percent", "As shares", Chart(h, { key: "percent", props: { type: "area", stacked: "percent", label: "Share of recurring revenue by source", series: sources, x: { kind: "time", unit: "month" }, format: { style: "currency", currency: "USD", digits: 0 } } })),
		item("gaps", "Gaps and one reading", Chart(h, { key: "gaps", props: { type: "area", label: "Readings with gaps", series: gapsAndOnePoint, x: { kind: "time" } } })),
		item("zeros", "All zeros", Chart(h, { key: "zeros", props: { type: "area", label: "Deploys this week", series: zeros, x: { kind: "category" } } })),
		item("nothing", "Nothing yet", Chart(h, { key: "nothing", props: { type: "area", label: "Revenue", series: nothing, x: { kind: "time" }, empty: "No revenue in this period." } })),
	)
}

export const example = { title: "Worst case" }
