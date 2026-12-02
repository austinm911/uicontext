import type { Html } from "@effect/ui/html"
import { Chart } from "../../../../src/charts/Chart.ts"
import { revenueAndCustomers } from "../_shared/metrics.ts"

// Weekly revenue as bars, read on the left, and paying customers as a line, read on the right. Each
// axis is titled with what it measures, and both share gridlines.
export const RevenueAndCustomers = <M>(h: Html.H<M>) =>
	Chart(h, {
		props: {
			type: "combo",
			label: "Weekly revenue and paying customers",
			series: revenueAndCustomers,
			x: { kind: "time", unit: "week", label: "Week of" },
			format: { style: "currency", currency: "USD", digits: 0 },
			endFormat: { style: "number" },
			// the customer line reads against its own range; the bars still start at zero
			zero: false,
			height: 260,
		},
		onEmit: { Highlighted: () => undefined, Selected: () => undefined, Toggled: () => undefined, RequestedRetry: () => undefined },
	})

export const example = { title: "Revenue and customers", stage: "fill" }
