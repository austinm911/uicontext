import type { ChartDatum, ChartSeries } from "../../../../src/charts/Data.ts"

// The worst realistic chart data: category names longer than any axis, numbers in the billions and
// below zero, a series of zeros, gaps, one point, and a series with nothing at all. The browser tests
// draw every chart with it at 320px. Test data only: no page of the site shows it.

export const longCategories: ReadonlyArray<ChartSeries> = [
	{
		id: "tickets",
		label: "Open tickets in the customer escalations queue",
		points: [
			{ x: "Billing, invoices, refunds and payment method changes", y: 1_284 },
			{ x: "Aleksandra Wiśniewska-Kowalczyk's enterprise accounts", y: 942 },
			{ x: "王秀英", y: 311 },
			{ x: "J", y: 1 },
			{ x: "🦊 Fox migrations", y: 0 },
		],
	},
]

export const hugeAndNegative: ReadonlyArray<ChartSeries> = [
	{ id: "revenue", label: "Net revenue", points: ["Q1", "Q2", "Q3", "Q4"].map((x, i) => ({ x, y: [48_213_904_117, -12_400_000_000, 3_100_000_000, -880_000_000][i] ?? 0 })) },
	{ id: "refunds", label: "Refunds", points: ["Q1", "Q2", "Q3", "Q4"].map((x, i) => ({ x, y: [-2_100_000_000, -9_000_000, 0, -1_400_000_000][i] ?? 0 })) },
]

export const zeros: ReadonlyArray<ChartSeries> = [
	{ id: "zero", label: "Deploys", points: ["Mon", "Tue", "Wed", "Thu", "Fri"].map((x) => ({ x, y: 0 })) },
]

export const gapsAndOnePoint: ReadonlyArray<ChartSeries> = [
	{ id: "gaps", label: "Readings with gaps", points: [10, null, null, 14, 18, null, 12].map((y, i) => ({ x: `2026-11-${String(i + 20).padStart(2, "0")}`, y })) },
	{ id: "one", label: "One reading", points: [{ x: "2026-11-23", y: 16 }] },
]

export const nothing: ReadonlyArray<ChartSeries> = [{ id: "none", label: "Nothing yet", points: [] }]

export const worstSlices: ReadonlyArray<ChartDatum> = [
	{ id: "a", label: "Customers on the legacy annual enterprise agreement", value: 48_213_904_117 },
	{ id: "b", label: "J", value: 1 },
	{ id: "c", label: "Refunded", value: -40 },
	{ id: "d", label: "王秀英", value: 0 },
]
