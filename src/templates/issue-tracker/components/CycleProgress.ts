import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Chart } from "../../../charts/Chart.ts"
import { chart } from "../../../charts/chart.stylex.ts"
import { ProgressRing } from "../../../charts/Radial.ts"
import type { Item } from "../../../domain/Record.ts"
import { sx } from "../../../Sx.ts"
import { color, font, radius, space } from "../../../tokens.stylex.ts"
import { burnUp, type Cycle, cycleState, cycleTotals, weekdaysLeft } from "../domain/Workspace.ts"

// A cycle's progress, as the cycles list and the cycle page show it: how full it is against the
// team's capacity, how much is started and completed, and the burn-up day by day, with the line a
// steady pace would follow.

const styles = stylex.create({
	stats: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: space.md, margin: 0 },
	stat: { display: "grid", gap: space.xxs, margin: 0, minWidth: 0 },
	statLabel: { display: "flex", alignItems: "center", gap: space.sm, color: color.muted, fontSize: font.sm },
	statValue: { margin: 0, fontSize: font.lg, fontWeight: 600, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" },
	statShare: { color: color.faint, fontSize: font.sm, fontWeight: 400 },
	swatch: { width: 8, height: 8, borderRadius: radius.sm, flexShrink: 0 },
	scope: { backgroundColor: chart.quiet },
	started: { backgroundColor: chart.s4 },
	completed: { backgroundColor: chart.s7 },
	capacity: { display: "flex", alignItems: "center", gap: space.sm, color: color.muted, fontSize: font.sm, whiteSpace: "nowrap" },
	capacityValue: { color: color.fg, fontWeight: 500, fontVariantNumeric: "tabular-nums" },
})

const percent = (part: number, whole: number) => (whole === 0 ? "0%" : `${Math.round((part / whole) * 100)}%`)
const pointsText = (n: number) => (n === 1 ? "1 point" : `${n.toLocaleString("en-US")} points`)

/** "Nov 23 → Dec 6" */
export const cycleDates = (cycle: Cycle) => {
	const day = (iso: string) => new Date(`${iso}T12:00:00.000Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
	return `${day(cycle.start)} → ${day(cycle.end)}`
}

/** "62% of capacity", with its ring: red past the team's capacity. */
export const CapacityMeter = <M>(h: Html.H<M>, cycle: Cycle, issues: ReadonlyArray<Item>) => {
	const totals = cycleTotals(cycle, issues)
	return h.span.attrs(sx(styles.capacity)).children(
		ProgressRing(h, { label: `${cycle.number} capacity`, value: totals.scope, max: cycle.capacity, size: 18, locale: "en-US" }),
		h.span.attrs(sx(styles.capacityValue)).children(percent(totals.scope, cycle.capacity)),
		"of capacity",
	)
}

/** Weekdays left in a current cycle, "Starts in 4 days" for an upcoming one, "Ended" otherwise. */
export const cycleWhen = (cycle: Cycle, now: string) => {
	const state = cycleState(cycle, now)
	if (state === "current") {
		const left = weekdaysLeft(cycle, now)
		return left === 1 ? "1 weekday left" : `${left} weekdays left`
	}
	return state === "upcoming" ? "Upcoming" : "Completed"
}

/** The three numbers and the burn-up chart. */
export const CycleProgress = <M>(h: Html.H<M>, options: { readonly cycle: Cycle; readonly issues: ReadonlyArray<Item>; readonly now: string; readonly height?: number }) => {
	const { cycle, issues, now } = options
	const totals = cycleTotals(cycle, issues)
	const days = burnUp(cycle, issues, now)
	const stat = (label: string, swatch: stylex.StyleXStyles, value: number, share: string | null) =>
		h.div.key(label).attrs(sx(styles.stat)).children(
			h.dt.attrs(sx(styles.statLabel)).children(h.span.attrs({ "aria-hidden": "true", ...sx(styles.swatch, swatch) }), label),
			h.dd.attrs(sx(styles.statValue)).children(pointsText(value), share !== null && h.span.attrs(sx(styles.statShare)).children(` · ${share}`)),
		)
	return [
		h.dl.key("stats").attrs(sx(styles.stats)).children(
			stat("Scope", styles.scope, totals.scope, null),
			stat("Started", styles.started, totals.started, percent(totals.started, totals.scope)),
			stat("Completed", styles.completed, totals.completed, percent(totals.completed, totals.scope)),
		),
		Chart(h, {
			key: `burnup:${cycle.id}`,
			props: {
				type: "line",
				label: `Cycle ${cycle.number} burn-up, in points`,
				x: { kind: "time", unit: "day" },
				curve: "linear",
				height: options.height ?? 220,
				legend: false,
				locale: "en-US",
				empty: "Nothing is planned into this cycle yet.",
				series: [
					{ id: "scope", label: "Scope", color: "quiet", points: days.map((d) => ({ x: d.date, y: d.scope })) },
					{ id: "started", label: "Started", color: 4, points: days.map((d) => ({ x: d.date, y: d.started + d.completed })) },
					{ id: "completed", label: "Completed", color: 7, points: days.map((d) => ({ x: d.date, y: d.completed })) },
					// the pace that finishes today's scope on the last day
					{ id: "target", label: "Target", color: 7, line: "dashed", points: [{ x: cycle.start, y: 0 }, { x: cycle.end, y: totals.scope }] },
				],
			},
			onEmit: { Highlighted: () => undefined, Selected: () => undefined, Toggled: () => undefined, RequestedRetry: () => undefined },
		}),
	]
}
