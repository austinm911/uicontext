import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ScatterChart, type ScatterSeries } from "../../../../src/charts/Scatter.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	cases: { display: "grid", gap: space.xl, inlineSize: "100%" },
	case: { display: "grid", gap: space.sm, minInlineSize: 0 },
	label: { margin: 0, color: color.muted, fontSize: font.sm },
})

// 1,284 accounts piled near the origin, one in the billions, a loss, and five on the very same spot
const crowded: ReadonlyArray<ScatterSeries> = [
	{
		id: "team",
		label: "Team",
		points: Array.from({ length: 1_284 }, (_, i) => ({ id: `t${i}`, label: `Account ${i + 1}`, x: 1 + ((i * 37) % 50), y: 1_000 + ((i * 7_919) % 40_000) })),
	},
	{
		id: "enterprise",
		label: "Customers on the legacy annual enterprise agreement",
		points: [
			{ id: "huge", label: "Northwind Industries Holdings International (EMEA) Ltd.", x: 48_213, y: 4_821_390_411 },
			{ id: "loss", label: "王秀英", x: 310, y: -12_400 },
			{ id: "rtl", label: "شركة الشرق الأوسط", x: 120, y: 61_000 },
			...Array.from({ length: 5 }, (_, i) => ({ id: `same${i}`, label: i === 0 ? "J" : `🦊 Fox ${i + 1}`, x: 64, y: 34_800 })),
		],
	},
]

// One dot of a bubble chart, sized in billions.
const one: ReadonlyArray<ScatterSeries> = [{ id: "one", label: "Deals", points: [{ id: "acme", label: "Acme", x: 1, y: 1, size: 48_213_904_117 }] }]

const nothing: ReadonlyArray<ScatterSeries> = [{ id: "none", label: "Accounts", points: [] }]

// 1,284 dots near the origin with one in the billions, a loss and stacked duplicates, a single bubble, and nothing.
export const ScatterWorstCase = <M>(h: Html.H<M>) => {
	const item = (key: string, label: string, chart: View.Content<M>) =>
		h.section.key(key).attrs(sx(styles.case)).children(h.p.attrs(sx(styles.label)).children(label), chart)
	return h.div.attrs(sx(styles.cases)).children(
		item("crowded", "1,284 dots, one in the billions", ScatterChart(h, { key: "crowded", props: { label: "Accounts by seats and revenue", x: { label: "Seats", zero: true }, y: { label: "Yearly revenue", format: { style: "currency", currency: "USD" } }, series: crowded } })),
		item("one", "One bubble", ScatterChart(h, { key: "one", props: { label: "Deals by size", x: { label: "Seats" }, y: { label: "Days to close" }, size: { label: "Deal value", format: { style: "currency", currency: "USD" } }, series: one } })),
		item("nothing", "Nothing yet", ScatterChart(h, { key: "nothing", props: { label: "Pages by load time and bounce rate", x: { label: "Load time" }, y: { label: "Bounce rate" }, series: nothing, emptyText: "No pages tracked yet." } })),
	)
}

export const example = { title: "Worst case" }
