import type { Html } from "effect/ui/html"
import type { ChartDatum } from "../../../../src/charts/Data.ts"
import { PieChart } from "../../../../src/charts/PieChart.ts"

const sources: ReadonlyArray<ChartDatum> = [
	{ id: "search", label: "Search", value: 41_200 },
	{ id: "direct", label: "Direct", value: 28_900 },
	{ id: "referral", label: "Referral partners", value: 12_400 },
	{ id: "social", label: "Social", value: 9_100 },
	{ id: "email", label: "Email newsletter", value: 6_300 },
	{ id: "docs", label: "Docs", value: 4_800 },
	{ id: "events", label: "Events", value: 1_900 },
	{ id: "podcasts", label: "Podcasts", value: 820 },
	{ id: "print", label: "Print", value: 140 },
	{ id: "other-web", label: "Other websites", value: 95 },
]

// Ten sources is more than eight colors can tell apart, so the smallest fold into Other. The table
// still lists every one.
export const SignupSources = <M>(h: Html.H<M>) =>
	PieChart(h, {
		props: { label: "Signups by source, last 30 days", data: sources, center: "signups", size: 180 },
		onEmit: { Highlighted: () => undefined, RequestedSelect: () => undefined, RequestedToggle: () => undefined, RequestedRetry: () => undefined },
	})

export const example = { title: "Many slices", description: "Past eight, the smallest slices fold into Other." }
