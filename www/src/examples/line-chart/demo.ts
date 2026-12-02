import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Chart } from "../../../../src/charts/Chart.ts"
import { sx } from "../../../../src/Sx.ts"
import { latency } from "../_shared/metrics.ts"

const styles = stylex.create({ frame: { inlineSize: "100%" } })

// API latency over a day, one reading every five minutes. Hover or tap to read both percentiles at
// once; focus the chart and use the arrow keys to step through them.
export const LatencyChart = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		Chart(h, {
			props: {
				type: "line",
				label: "API latency, last 24 hours",
				series: latency,
				x: { kind: "time", label: "Time" },
				format: { style: "unit", unit: "millisecond", digits: 0 },
				height: 260,
			},
			onEmit: { Highlighted: () => undefined, Selected: () => undefined, Toggled: () => undefined, RequestedRetry: () => undefined },
		}),
	)

export const example = { title: "Latency", stage: "fill" }
