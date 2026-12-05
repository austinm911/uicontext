import type { Html } from "effect/ui/html"
import { ScatterChart } from "../../../../src/charts/Scatter.ts"

export const Deals = <M>(h: Html.H<M>) =>
	ScatterChart(h, {
		props: {
			label: "Deals",
			x: { label: "Days to close" },
			y: { label: "Deal size", format: { style: "currency", currency: "USD" } },
			series: [{ id: "won", label: "Won", points: [{ id: "a", label: "Acme", x: 21, y: 12_000 }, { id: "b", label: "Globex", x: 64, y: 48_000 }] }],
		},
		onEmit: { Highlighted: () => undefined, Selected: () => undefined, RequestedRetry: () => undefined },
	})
