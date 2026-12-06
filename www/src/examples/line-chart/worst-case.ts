import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Chart } from "../../../../src/charts/Chart.ts"
import type { ChartSeries } from "../../../../src/charts/Data.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { gapsAndOnePoint, hugeAndNegative, nothing, zeros } from "../_shared/chart-worst-case.ts"

const styles = stylex.create({
	cases: { display: "grid", gap: space.xl, inlineSize: "100%" },
	case: { display: "grid", gap: space.sm, minInlineSize: 0 },
	label: { margin: 0, color: color.muted, fontSize: font.sm },
})

// eight lines, each named longer than the legend has room for
const crowded: ReadonlyArray<ChartSeries> = [
	"Aleksandra Wiśniewska-Kowalczyk's enterprise accounts",
	"Billing, invoices, refunds and payment method changes",
	"王秀英",
	"الحسابات المؤسسية",
	"J",
	"🦊 Fox migrations",
	"Benachrichtigungseinstellungen",
	"https://example.com/workspaces/acme/projects/q3-launch",
].map((label, s) => ({
	id: `s${s}`,
	label,
	points: Array.from({ length: 12 }, (_, i) => ({ x: `2026-${String(i + 1).padStart(2, "0")}-01`, y: Math.round(1_284 * (1 + Math.sin(i / 2 + s)) * (s + 1)) })),
}))

// Gaps and a lone reading, billions below zero, eight long-named lines, all zeros, and nothing.
export const LineChartWorstCase = <M>(h: Html.H<M>) => {
	const item = (key: string, label: string, chart: View.Content<M>) =>
		h.section.key(key).attrs(sx(styles.case)).children(h.p.attrs(sx(styles.label)).children(label), chart)
	return h.div.attrs(sx(styles.cases)).children(
		item("gaps", "Gaps and one reading", Chart(h, { key: "gaps", props: { type: "line", label: "Sensor readings with gaps", series: gapsAndOnePoint, x: { kind: "time", label: "Day" }, markers: true } })),
		item("huge", "Billions, below zero", Chart(h, { key: "huge", props: { type: "line", label: "Net revenue and refunds by quarter", series: hugeAndNegative, x: { kind: "category", label: "Quarter" }, format: { style: "currency", currency: "USD", digits: 0 } } })),
		item("crowded", "Eight long names", Chart(h, { key: "crowded", props: { type: "line", label: "Open tickets by queue, this year", series: crowded, x: { kind: "time", unit: "month" } } })),
		item("zeros", "All zeros", Chart(h, { key: "zeros", props: { type: "line", label: "Deploys this week", series: zeros, x: { kind: "category" } } })),
		item("nothing", "Nothing yet", Chart(h, { key: "nothing", props: { type: "line", label: "Readings", series: nothing, x: { kind: "time" }, empty: "No readings in this period." } })),
	)
}

export const example = { title: "Worst case" }
