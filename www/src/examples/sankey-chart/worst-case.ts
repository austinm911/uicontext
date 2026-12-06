import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { SankeyChart, type SankeyLink, type SankeyNode } from "../../../../src/charts/Sankey.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	cases: { display: "grid", gap: space.xl, inlineSize: "min(100%, 52rem)" },
	case: { display: "grid", gap: space.sm, minInlineSize: 0 },
	label: { margin: 0, color: color.muted, fontSize: font.sm },
})

// one source in the millions beside one of a single trial, names that run long or have no spaces,
// right-to-left and CJK names, and a flow of zero
const nodes: ReadonlyArray<SankeyNode> = [
	{ id: "search", label: "Search, ads and newsletter links from partner sites", color: 1 },
	{ id: "referral", label: "https://example.com/referrals/northwind-industries-holdings", color: 2 },
	{ id: "social", label: "وسائل التواصل", color: 3 },
	{ id: "one", label: "J", color: 4 },
	{ id: "activated", label: "王秀英のチーム", color: 5 },
	{ id: "idle", label: "Never set up", color: "quiet" },
	{ id: "paid", label: "Upgraded to the legacy annual enterprise agreement", color: 6 },
	{ id: "churned", label: "Trial ended", color: "quiet" },
]

const links: ReadonlyArray<SankeyLink> = [
	{ from: "search", to: "activated", value: 1_284_000 },
	{ from: "search", to: "idle", value: 3_100_442 },
	{ from: "referral", to: "activated", value: 940 },
	{ from: "referral", to: "idle", value: 0 },
	{ from: "social", to: "activated", value: 12 },
	{ from: "one", to: "idle", value: 1 },
	{ from: "activated", to: "paid", value: 1 },
	{ from: "activated", to: "churned", value: 1_284_951 },
	{ from: "idle", to: "churned", value: 3_100_443 },
]

// Millions beside one, long and right-to-left names, a flow of zero, and nothing at all.
export const SankeyWorstCase = <M>(h: Html.H<M>) => {
	const item = (key: string, label: string, chart: View.Content<M>) =>
		h.section.key(key).attrs(sx(styles.case)).children(h.p.attrs(sx(styles.label)).children(label), chart)
	const ignore = { RequestedOpen: () => undefined }
	return h.div.attrs(sx(styles.cases)).children(
		item("lopsided", "Millions beside one", SankeyChart(h, { key: "lopsided", props: { id: "worst-lopsided", label: "Trials in October, by source and outcome", nodes, links, stages: ["Where the customer first heard of us", "First week", "End of trial"], locale: "en-US" }, onEmit: ignore })),
		item("nothing", "No flows yet", SankeyChart(h, { key: "nothing", props: { id: "worst-nothing", label: "Trials today", nodes: [], links: [], locale: "en-US" }, onEmit: ignore })),
	)
}

export const example = { title: "Worst case" }
