import type { Html } from "@effect/ui/html"
import { Chart } from "../../../../src/charts/Chart.ts"
import { revenueForecast } from "../_shared/metrics.ts"

// The forecast starts at the last actual month and carries on dashed, in the same color.
export const RevenueForecast = <M>(h: Html.H<M>) =>
	Chart(h, {
		props: {
			type: "line",
			label: "Revenue and forecast",
			series: revenueForecast,
			x: { kind: "time", unit: "month", label: "Month" },
			format: { style: "currency", currency: "USD", digits: 0 },
			curve: "smooth",
			legend: false,
		},
		onEmit: { Highlighted: () => undefined, Selected: () => undefined, Toggled: () => undefined, RequestedRetry: () => undefined },
	})

export const example = { title: "Forecast", description: "A dashed series picks up where the actuals end. The curve is smoothed without overshooting any point.", stage: "fill" }
