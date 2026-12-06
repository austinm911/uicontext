import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Treemap, type TreemapGroup, type TreemapItem } from "../../../../src/charts/Treemap.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ cases: { display: "grid", gap: space.xl, inlineSize: "100%" } })

const usd = { style: "currency", currency: "USD" } as const

const groups: ReadonlyArray<TreemapGroup> = [
	{ id: "compute", label: "Compute, including reserved and spot capacity" },
	{ id: "data", label: "البيانات" },
	{ id: "other", label: "其他" },
]

// one service is most of the bill, 200 are slivers, one name has no space to break at, one costs nothing
const items: ReadonlyArray<TreemapItem> = [
	{ id: "instances", label: "Instances", value: 48_213_904, group: "compute" },
	{ id: "warehouse", label: "analytics-warehouse-eu-west-1-production-replica", value: 1_284_000, group: "data" },
	{ id: "postgres", label: "قاعدة البيانات", value: 940_000, group: "data" },
	{ id: "free", label: "Free tier", value: 0, group: "other" },
	...Array.from({ length: 200 }, (_, i) => ({ id: `fn${i}`, label: i === 0 ? "🦊" : `function-${i + 1}`, value: 1 + (i % 9), group: "other" })),
]

// One part dwarfing 200 slivers, a single part, and a whole of zero.
export const TreemapWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.cases)).children(
		Treemap(h, { label: "Cloud spend, November", items, groups, format: usd }),
		Treemap(h, { label: "Disk use by folder", items: [{ id: "j", label: "J", value: 1 }], height: 120 }),
		Treemap(h, { label: "Refunds by product", items: [{ id: "a", label: "Team", value: 0 }, { id: "b", label: "Business", value: 0 }], format: usd, height: 120 }),
	)

export const example = { title: "Worst case" }
