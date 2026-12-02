import type { Html } from "@effect/ui/html"
import { Chart } from "../../../../src/charts/Chart.ts"
import { tenThousand } from "../_shared/metrics.ts"

const series = tenThousand()

// A week of host metrics, one reading a minute: 10,000 points per line. The chart draws the first,
// lowest, highest and last point of each pixel column, so it stays smooth and every spike shows.
export const HostMetrics = <M>(h: Html.H<M>) =>
	Chart(h, {
		props: {
			type: "line",
			label: "Host CPU and memory, one reading a minute",
			series,
			x: { kind: "time" },
			format: { style: "unit", unit: "percent", digits: 1 },
			zero: true,
		},
		onEmit: { Highlighted: () => undefined, Selected: () => undefined, Toggled: () => undefined, RequestedRetry: () => undefined },
	})

export const example = { title: "10,000 points", description: "Two lines of 10,000 readings each. Hover and arrow keys still read every point.", stage: "fill" }
