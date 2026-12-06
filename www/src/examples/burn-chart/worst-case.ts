import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type BurnDay, BurnChart } from "../../../../src/charts/Burn.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	cases: { display: "grid", gap: space.xxl, inlineSize: "min(100%, 44rem)" },
	case: { display: "grid", gap: space.sm, minInlineSize: 0 },
	label: { margin: 0, color: color.muted, fontSize: font.sm },
})

// the scope triples on the third day and work barely moves
const ballooned: ReadonlyArray<BurnDay> = [
	{ date: "2026-11-23", scope: 412, started: 20, completed: 4 },
	{ date: "2026-11-24", scope: 412, started: 31, completed: 9 },
	{ date: "2026-11-25", scope: 1_284, started: 48, completed: 12 },
	{ date: "2026-11-26", scope: 1_284, started: 52, completed: 12 },
	{ date: "2026-11-27", scope: 1_291, started: 60, completed: 19 },
]

// a week in and nothing done
const stalled: ReadonlyArray<BurnDay> = Array.from({ length: 6 }, (_, i) => ({ date: `2026-11-${String(16 + i).padStart(2, "0")}`, scope: 40, completed: 0 }))

// Scope that triples, a cycle with nothing done, one with nothing planned, and a long name in hours.
export const BurnWorstCase = <M>(h: Html.H<M>) => {
	const item = (key: string, label: string, chart: View.Content<M>) =>
		h.section.key(key).attrs(sx(styles.case)).children(h.p.attrs(sx(styles.label)).children(label), chart)
	return h.div.attrs(sx(styles.cases)).children(
		item("ballooned", "Scope triples, a long name", BurnChart(h, { key: "worst-ballooned", label: "Customer escalations notification dispatcher rewrite, phase two", start: "2026-11-23", end: "2027-03-31", days: ballooned, unit: { one: "hour", other: "hours" }, locale: "en-US" })),
		item("stalled", "Nothing done yet", BurnChart(h, { key: "worst-stalled", label: "Cycle 15", start: "2026-11-16", end: "2026-11-27", days: stalled, mode: "down", locale: "en-US" })),
		item("empty", "Nothing planned in", BurnChart(h, { key: "worst-empty", label: "王秀英 · cycle 1", start: "2026-12-01", end: "2026-12-12", days: [], locale: "en-US" })),
	)
}

export const example = { title: "Worst case" }
