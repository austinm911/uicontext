import type { Html } from "effect/ui/html"
import { Chart } from "../../../../src/charts/Chart.ts"
import type { ChartSeries } from "../../../../src/charts/Data.ts"

// Give each series a `mark` (bar or line) and put the one with its own scale on the `end` axis.
export const RevenueAndCustomers = <M>(h: Html.H<M>, series: ReadonlyArray<ChartSeries>) =>
	Chart(h, {
		props: {
			type: "combo",
			label: "Weekly revenue and paying customers",
			series,
			x: { kind: "time", unit: "week" },
			format: { style: "currency", currency: "USD", digits: 0 },
			endFormat: { style: "number" },
		},
		onEmit: { Highlighted: () => undefined, RequestedSelect: () => undefined, RequestedToggle: () => undefined, RequestedRetry: () => undefined },
	})
