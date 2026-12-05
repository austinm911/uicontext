import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Dashboard, type DashboardKpi, DashboardRange } from "../../../src/blocks/Dashboard.ts"
import type { ChartSeries } from "../../../src/charts/Data.ts"
import { customersByPlan, mrr, signupsByPlan, ticketsByStatus } from "../examples/_shared/metrics.ts"

const months: Record<DashboardRange, number> = { quarter: 3, half: 6, year: 12 }
const lastMonths = (series: ReadonlyArray<ChartSeries>, n: number) => series.map((s) => ({ ...s, points: s.points.slice(-n) }))
const revenueBy: Record<DashboardRange, ReadonlyArray<ChartSeries>> = { quarter: lastMonths(mrr, 3), half: lastMonths(mrr, 6), year: lastMonths(mrr, 12) }

const total = mrr[0]?.points.map((_, i) => mrr.reduce((sum, s) => sum + (s.points[i]?.y ?? 0), 0)) ?? []
const signups = signupsByPlan[0]?.points.map((_, i) => signupsByPlan.reduce((sum, s) => sum + (s.points[i]?.y ?? 0), 0)) ?? []
const growth = (values: ReadonlyArray<number>, back: number) => {
	const last = values.at(-1) ?? 0
	const before = values.at(-1 - back) ?? 0
	return before === 0 ? 0 : (last - before) / before
}
const period: Record<DashboardRange, string> = { quarter: "vs August", half: "vs May", year: "vs last November" }

const kpisFor = (range: DashboardRange): ReadonlyArray<DashboardKpi> => [
	{ id: "mrr", label: "Recurring revenue", value: total.at(-1) ?? null, format: { style: "currency", currency: "USD" }, change: growth(total, months[range]), period: period[range], trend: total.slice(-months[range]) },
	{ id: "customers", label: "Paying customers", value: 4_240, change: range === "year" ? 0.31 : range === "half" ? 0.14 : 0.06, period: period[range] },
	{ id: "signups", label: "Weekly signups", value: signups.at(-1) ?? null, change: growth(signups, 1), period: "vs last week", trend: signups },
	{ id: "churn", label: "Monthly churn", value: 0.018, format: { style: "percent" }, change: -0.004, period: "vs October", good: "down" },
]

const Message = UiSchema.TaggedEnum({ RequestedDashboardRange: { range: DashboardRange } })

export const DashboardPreview = Html.component({
	name: "DashboardPreview",
	model: Schema.Struct({ range: DashboardRange }),
	message: Message,
}).make({
	init: () => ({ range: "half" as const }),
	update: { RequestedDashboardRange: ($, { range }) => $.evolve({ range }) },
	view: (h, { range }) =>
		Dashboard(h, {
			props: { title: "Overview", range, kpis: kpisFor(range), revenue: revenueBy[range], plans: customersByPlan, tickets: ticketsByStatus },
			onEmit: {
				RequestedRange: ({ range }) => Message.RequestedDashboardRange({ range }),
				RequestedRetry: () => undefined,
				RequestedSelectMonth: () => undefined,
				RequestedSelectPlan: () => undefined,
			},
		}),
})
