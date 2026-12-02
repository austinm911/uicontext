import type { Html } from "@effect/ui/html"
import { Chart } from "../../../../src/charts/Chart.ts"
import { revenueVsLastYear } from "../_shared/metrics.ts"

// This year against last: the comparison is dashed and set back in gray, so this year leads.
export const RevenueComparison = <M>(h: Html.H<M>) =>
	Chart(h, {
		props: {
			type: "line",
			label: "Revenue, this year and last",
			series: revenueVsLastYear,
			x: { kind: "time", unit: "month", label: "Month" },
			format: { style: "currency", currency: "USD", digits: 0 },
			markers: true,
		},
		onEmit: { Highlighted: () => undefined, Selected: () => undefined, Toggled: () => undefined, RequestedRetry: () => undefined },
	})

export const example = { title: "Against last year", description: "A dashed, gray comparison series, with a marker on every month.", stage: "fill" }
