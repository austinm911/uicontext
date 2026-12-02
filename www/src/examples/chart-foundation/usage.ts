import { formatShort, formatTime, formatValue, tickFormatter } from "../../../../src/charts/Format.ts"
import { niceTicks } from "../../../../src/charts/Scale.ts"

// The pieces under every chart work on their own, for your own tables and labels.
const usd = { style: "currency", currency: "USD" } as const

export const revenueText = formatValue(248_120, usd) // "$248,120.00"
export const revenueShort = formatShort(248_120, usd) // "$248.1K"
export const month = formatTime(Date.UTC(2026, 10, 1), "month") // "November 2026"

const ticks = niceTicks(0, 248_120, 5) // 0, 50,000 … 250,000
export const axisLabels = ticks.values.map(tickFormatter(ticks.values, usd)) // "$0", "$50K" … "$250K"
