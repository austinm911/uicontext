import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { ChartDatum } from "../../../../src/charts/Data.ts"
import { PieChart } from "../../../../src/charts/PieChart.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { worstSlices } from "../_shared/chart-worst-case.ts"

const styles = stylex.create({
	cases: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 18rem), 1fr))", gap: space.xl, inlineSize: "100%" },
	case: { display: "grid", alignContent: "start", gap: space.sm, minInlineSize: 0 },
	label: { margin: 0, color: color.muted, fontSize: font.sm },
})

// twenty plans, most too thin to see, so the small ones fold into Other
const many: ReadonlyArray<ChartDatum> = [
	{ id: "free", label: "Free", value: 1_284_000 },
	{ id: "ar", label: "الخطة المؤسسية", value: 94_210 },
	{ id: "ja", label: "チームプラン", value: 41_002 },
	...Array.from({ length: 17 }, (_, i) => ({ id: `p${i}`, label: i === 0 ? "Benachrichtigungseinstellungen" : `Plan ${i + 1}`, value: 1_284 - i * 70 })),
]

const zeros: ReadonlyArray<ChartDatum> = [
	{ id: "a", label: "Team", value: 0 },
	{ id: "b", label: "Business", value: 0 },
]

// Billions beside one, a negative and a zero, twenty slices, every slice zero, and a single slice.
export const DonutChartWorstCase = <M>(h: Html.H<M>) => {
	const item = (key: string, label: string, chart: View.Content<M>) =>
		h.section.key(key).attrs(sx(styles.case)).children(h.p.attrs(sx(styles.label)).children(label), chart)
	return h.div.attrs(sx(styles.cases)).children(
		item("extremes", "Billions beside one", PieChart(h, { key: "extremes", props: { label: "Customers by agreement", data: worstSlices, center: "customers" } })),
		item("many", "Twenty slices", PieChart(h, { key: "many", props: { label: "Accounts by plan", data: many, center: "accounts" } })),
		item("one", "One slice", PieChart(h, { key: "one", props: { label: "Seats by plan", data: [{ id: "only", label: "Customers on the legacy annual enterprise agreement", value: 1 }], center: "seat" } })),
		item("zeros", "Every slice zero", PieChart(h, { key: "zeros", props: { label: "Refunds by plan", data: zeros, center: "refunds", empty: "No refunds this month." } })),
	)
}

export const example = { title: "Worst case" }
