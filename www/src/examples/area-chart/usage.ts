import type { Html } from "effect/ui/html"
import { Chart } from "../../../../src/charts/Chart.ts"
import type { ChartSeries } from "../../../../src/charts/Data.ts"

export const RevenueArea = <M>(h: Html.H<M>, series: ReadonlyArray<ChartSeries>) =>
	Chart(h, {
		props: {
			type: "area",
			stacked: "stacked",
			label: "Monthly recurring revenue by source",
			series,
			x: { kind: "time", unit: "month" },
			format: { style: "currency", currency: "USD", digits: 0 },
		},
		onEmit: { Highlighted: () => undefined, RequestedSelect: () => undefined, RequestedToggle: () => undefined, RequestedRetry: () => undefined },
	})
