import type { Html } from "@effect/ui/html"
import { RadialChart } from "../../../../src/charts/Radial.ts"

// This month's plan limits, one ring each, named with their values beside the rings.
export const PlanLimits = <M>(h: Html.H<M>) =>
	RadialChart(h, {
		label: "Plan limits this month",
		rings: [
			{ id: "runs", label: "Workflow runs", value: 8_420, max: 10_000 },
			{ id: "seats", label: "Seats", value: 41, max: 50 },
			{ id: "storage", label: "Storage, GB", value: 62, max: 250 },
		],
	})

export const example = { title: "Nested", description: "Several limits as nested rings, each read as a meter." }
