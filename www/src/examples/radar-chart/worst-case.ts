import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { RadarChart } from "../../../../src/charts/Radar.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	cases: { display: "grid", gap: space.xl, inlineSize: "min(100%, 44rem)" },
	case: { display: "grid", gap: space.sm, minInlineSize: 0 },
	label: { margin: 0, color: color.muted, fontSize: font.sm },
})

// eight measures with long, one-letter, CJK and right-to-left names, each on its own scale
const axes = [
	{ id: "code", label: "Coding in large, unfamiliar repositories" },
	{ id: "math", label: "数学" },
	{ id: "reading", label: "القراءة" },
	{ id: "tools", label: "Benachrichtigungseinstellungen" },
	{ id: "safety", label: "Safety" },
	{ id: "speed", label: "Tokens per second", max: 1_284 },
	{ id: "cost", label: "Cost per million tokens, in dollars", max: 48 },
	{ id: "j", label: "J" },
]

// one release is missing three measures; one scores over the top; one is all zeros
const series = [
	{ id: "now", label: "Release 4.2, preview build for customers on the enterprise agreement", values: { code: 82, math: 74, reading: 88, tools: 79, safety: 91, speed: 1_284, cost: 48, j: 100 } },
	{ id: "last", label: "Release 4.1", dashed: true, color: "quiet" as const, values: { code: 71, reading: 85, safety: 89, speed: 640, cost: 12 } },
	{ id: "over", label: "🦊 Fox", values: { code: 140, math: 0, reading: 0, tools: 0, safety: 0, speed: 9_999, cost: 0, j: 0 } },
	{ id: "zero", label: "王秀英", values: { code: 0, math: 0, reading: 0, tools: 0, safety: 0, speed: 0, cost: 0, j: 0 } },
]

// Eight long-named measures on their own scales with values missing and over the top, and three measures at zero.
export const RadarWorstCase = <M>(h: Html.H<M>) => {
	const item = (key: string, label: string, chart: View.Content<M>) =>
		h.section.key(key).attrs(sx(styles.case)).children(h.p.attrs(sx(styles.label)).children(label), chart)
	return h.div.attrs(sx(styles.cases)).children(
		item("crowded", "Long names, missing and over-the-top values", RadarChart(h, { key: "crowded", props: { id: "worst-crowded", label: "Evals, four builds compared", axes, max: 100, series, locale: "en-US" } })),
		item("zeros", "Three measures, all zero", RadarChart(h, { key: "zeros", props: { id: "worst-zeros", label: "Plans compared", axes: [{ id: "a", label: "Price" }, { id: "b", label: "Speed" }, { id: "c", label: "Support" }], series: [{ id: "team", label: "Team", values: { a: 0, b: 0, c: 0 } }], locale: "en-US" } })),
	)
}

export const example = { title: "Worst case" }
