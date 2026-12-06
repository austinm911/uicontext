import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { ChartDay } from "../../../../src/charts/Data.ts"
import { Heatmap } from "../../../../src/charts/Heatmap.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	cases: { display: "grid", gap: space.xl, inlineSize: "100%" },
	case: { display: "grid", gap: space.sm, minInlineSize: 0 },
	label: { margin: 0, color: color.muted, fontSize: font.sm },
})

const dayMs = 86_400_000
const start = Date.parse("2025-12-01T00:00:00Z")
const isoOf = (i: number) => new Date(start + i * dayMs).toISOString().slice(0, 10)

// a quiet year with one day of 1,284, so every other day shades as nearly nothing
const spike: ReadonlyArray<ChartDay> = Array.from({ length: 365 }, (_, i) => ({ date: isoOf(i), value: i === 200 ? 1_284 : i % 9 === 0 ? 1 : 0 }))

// 48 billion requests a day, in a compact format
const huge: ReadonlyArray<ChartDay> = Array.from({ length: 365 }, (_, i) => ({ date: isoOf(i), value: 48_213_904_117 - ((i * 7_919) % 365) * 100_000_000 }))

// A year with one huge day, billions every day, a year of nothing, and one day of data.
export const HeatmapWorstCase = <M>(h: Html.H<M>) => {
	const item = (key: string, label: string, chart: View.Content<M>) =>
		h.section.key(key).attrs(sx(styles.case)).children(h.p.attrs(sx(styles.label)).children(label), chart)
	return h.div.attrs(sx(styles.cases)).children(
		item("spike", "One day dwarfs the year", Heatmap(h, { key: "spike", props: { label: "Production deploys for the customer escalations notification dispatcher", days: spike, end: "2026-11-30", noun: { one: "deploy", other: "deploys" } } })),
		item("huge", "Billions a day", Heatmap(h, { key: "huge", props: { label: "API requests served", days: huge, end: "2026-11-30", noun: { one: "request", other: "requests" }, format: { style: "compact" } } })),
		item("nothing", "A year of nothing", Heatmap(h, { key: "nothing", props: { label: "Incidents", days: [], end: "2026-11-30", noun: { one: "incident", other: "incidents" } } })),
		item("one", "One day of data", Heatmap(h, { key: "one", props: { label: "王秀英 · commits", days: [{ date: "2026-11-30", value: 1 }], noun: { one: "commit", other: "commits" } } })),
	)
}

export const example = { title: "Worst case" }
