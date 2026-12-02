import type { Html } from "@effect/ui/html"
import { Chart } from "../../../../src/charts/Chart.ts"
import { signupsByPlan } from "../_shared/metrics.ts"

// Each week's signups as shares of 100%, to see the mix shift toward paid plans. The tooltip keeps
// the counts beside each share.
export const SignupMix = <M>(h: Html.H<M>) =>
	Chart(h, {
		props: {
			type: "area",
			stacked: "percent",
			label: "Signups by plan, share of each week",
			series: signupsByPlan,
			x: { kind: "time", unit: "week", label: "Week of" },
			curve: "smooth",
		},
		onEmit: { Highlighted: () => undefined, Selected: () => undefined, Toggled: () => undefined, RequestedRetry: () => undefined },
	})

export const example = { title: "Share of 100%", description: "Stacked as percentages, smoothed. Hide a plan and the rest fill the whole again.", stage: "fill" }
