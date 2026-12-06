import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Chart } from "../../../../src/charts/Chart.ts"
import type { ChartSeries } from "../../../../src/charts/Data.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { hugeAndNegative, longCategories, nothing, zeros } from "../_shared/chart-worst-case.ts"

const styles = stylex.create({
	cases: { display: "grid", gap: space.xl, inlineSize: "100%" },
	case: { display: "grid", gap: space.sm, minInlineSize: 0 },
	label: { margin: 0, color: color.muted, fontSize: font.sm },
})

// forty categories, one with no space to break at and one right to left
const many: ReadonlyArray<ChartSeries> = [
	{
		id: "views",
		label: "Views",
		points: Array.from({ length: 40 }, (_, i) => ({
			x: i === 0 ? "/docs/getting-started/installation-and-configuration-for-self-hosted-deployments" : i === 1 ? "الصفحة الرئيسية" : `/page-${i + 1}`,
			y: Math.round(18_420 / (i + 1)),
		})),
	},
]

// Names longer than the axis, both ways up, billions below zero, forty categories, all zeros and nothing.
export const BarChartWorstCase = <M>(h: Html.H<M>) => {
	const item = (key: string, label: string, chart: View.Content<M>) =>
		h.section.key(key).attrs(sx(styles.case)).children(h.p.attrs(sx(styles.label)).children(label), chart)
	return h.div.attrs(sx(styles.cases)).children(
		item("sideways", "Long names, sideways", Chart(h, { key: "sideways", props: { type: "bar", horizontal: true, label: "Open tickets in the customer escalations queue", series: longCategories, x: { kind: "category", label: "Queue" } } })),
		item("upright", "Long names, upright", Chart(h, { key: "upright", props: { type: "bar", label: "Open tickets by queue", series: longCategories, x: { kind: "category", label: "Queue" } } })),
		item("huge", "Billions, below zero", Chart(h, { key: "huge", props: { type: "bar", label: "Net revenue and refunds by quarter", series: hugeAndNegative, x: { kind: "category", label: "Quarter" }, format: { style: "currency", currency: "USD", digits: 0 } } })),
		item("many", "Forty categories", Chart(h, { key: "many", props: { type: "bar", label: "Views by page", series: many, x: { kind: "category", label: "Page" } } })),
		item("zeros", "All zeros", Chart(h, { key: "zeros", props: { type: "bar", label: "Deploys this week", series: zeros, x: { kind: "category" } } })),
		item("nothing", "Nothing yet", Chart(h, { key: "nothing", props: { type: "bar", label: "Tickets", series: nothing, x: { kind: "category" }, empty: "No tickets in this period." } })),
	)
}

export const example = { title: "Worst case" }
