import type { Html } from "@effect/ui/html"
import { Chart } from "../../../../src/charts/Chart.ts"
import { mrr } from "../_shared/metrics.ts"

// Monthly recurring revenue and what it's made of. The tooltip lists each source and the total.
export const RevenueArea = <M>(h: Html.H<M>) =>
	Chart(h, {
		props: {
			type: "area",
			stacked: "stacked",
			label: "Monthly recurring revenue by source",
			series: mrr,
			x: { kind: "time", unit: "month", label: "Month" },
			format: { style: "currency", currency: "USD", digits: 0 },
			height: 260,
		},
		onEmit: { Highlighted: () => undefined, Selected: () => undefined, Toggled: () => undefined, RequestedRetry: () => undefined },
	})

export const example = { title: "Recurring revenue", stage: "fill" }
