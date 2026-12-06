import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Histogram } from "../../../../src/charts/Histogram.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	cases: { display: "grid", gap: space.xl, inlineSize: "min(100%, 44rem)" },
	case: { display: "grid", gap: space.sm, minInlineSize: 0 },
	label: { margin: 0, color: color.muted, fontSize: font.sm },
})

// 10,000 order totals: most small, a few in the millions, and refunds below zero
const orders = Array.from({ length: 10_000 }, (_, i) => (i % 997 === 0 ? -((i % 7) + 1) * 1_284 : i % 2_500 === 0 ? 4_821_390 : Math.round(20 + ((i * 7_919) % 1_000) ** 1.4 / 4)))

// Ten thousand values with outliers in the millions, every value the same, a single value, and none.
export const HistogramWorstCase = <M>(h: Html.H<M>) => {
	const item = (key: string, label: string, chart: View.Content<M>) =>
		h.section.key(key).attrs(sx(styles.case)).children(h.p.attrs(sx(styles.label)).children(label), chart)
	const ignore = { ChangedRange: () => undefined, CommittedRange: () => undefined }
	return h.div.attrs(sx(styles.cases)).children(
		item("outliers", "10,000 orders, refunds and millions", Histogram(h, { key: "outliers", props: { id: "worst-outliers", label: "Order totals from customers on the legacy annual enterprise agreement", values: orders, unit: "order", format: { style: "currency", currency: "USD", digits: 0 }, markers: [{ value: 0, label: "Zero" }, { value: 4_821_390, label: "Largest order on record" }], locale: "en-US" }, onEmit: ignore })),
		item("same", "Every value the same", Histogram(h, { key: "same", props: { id: "worst-same", label: "Seats per account", values: Array.from({ length: 1_284 }, () => 5), unit: "account", locale: "en-US" }, onEmit: ignore })),
		item("one", "One value, with a range", Histogram(h, { key: "one", props: { id: "worst-one", label: "Response time", values: [412], unit: "request", format: { style: "unit", unit: "millisecond", digits: 0 }, range: [0, 1_000], locale: "en-US" }, onEmit: ignore })),
		item("none", "No values", Histogram(h, { key: "none", props: { id: "worst-none", label: "Response time", values: [], unit: "request", format: { style: "unit", unit: "millisecond", digits: 0 }, locale: "en-US" }, onEmit: ignore })),
	)
}

export const example = { title: "Worst case" }
