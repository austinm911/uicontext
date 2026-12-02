import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Stat } from "../../../../src/charts/Stat.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { latency, mrr, signupsByPlan, ticketsByStatus } from "../_shared/metrics.ts"

const styles = stylex.create({
	row: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))", gap: space.lg, inlineSize: "100%" },
})

const revenue = mrr[0]?.points.map((_, i) => mrr.reduce((sum, s) => sum + (s.points[i]?.y ?? 0), 0)) ?? []
const signups = signupsByPlan[0]?.points.map((_, i) => signupsByPlan.reduce((sum, s) => sum + (s.points[i]?.y ?? 0), 0)) ?? []
const p95 = (latency[1]?.points ?? []).filter((_, i) => i % 24 === 0).map((p) => p.y)
const open = ticketsByStatus[0]?.points.map((p) => p.y) ?? []
const change = (values: ReadonlyArray<number | null>) => {
	const last = values.at(-1) ?? 0
	const before = values.at(-2) ?? 0
	return before === null || before === 0 || last === null ? 0 : (last - before) / before
}

// The numbers a team checks first. Latency going down is good, so its drop is green; open tickets
// going up is bad.
export const KpiRow = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.row)).children(
		Stat(h, { label: "Recurring revenue", value: revenue.at(-1) ?? null, format: { style: "currency", currency: "USD" }, change: { value: change(revenue), period: "vs October" }, trend: revenue }),
		Stat(h, { label: "Weekly signups", value: signups.at(-1) ?? null, change: { value: change(signups), period: "vs last week" }, trend: signups }),
		Stat(h, { label: "p95 latency", value: p95.at(-1) ?? null, format: { style: "unit", unit: "millisecond" }, change: { value: -0.12, period: "vs yesterday" }, good: "down", trend: p95 }),
		Stat(h, { label: "Open tickets", value: open.reduce<number>((sum, v) => sum + (v ?? 0), 0), change: { value: 14, period: "vs last week", as: "absolute" }, good: "down" }),
	)

export const example = { title: "Key numbers", stage: "fill" }
