import type { Html } from "@effect/ui/html"
import { Chart } from "../../../../src/charts/Chart.ts"
import { ticketsByStatus } from "../_shared/metrics.ts"

// Support tickets this week, grouped by status. Hover a day to read all three.
export const TicketsByDay = <M>(h: Html.H<M>) =>
	Chart(h, {
		props: {
			type: "bar",
			label: "Tickets by status, this week",
			series: ticketsByStatus,
			x: { kind: "category", label: "Day" },
		},
		onEmit: { Highlighted: () => undefined, Selected: () => undefined, Toggled: () => undefined, RequestedRetry: () => undefined },
	})

export const example = { title: "Tickets by status", stage: "fill" }
