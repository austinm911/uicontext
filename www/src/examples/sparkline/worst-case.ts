import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { formatShort } from "../../../../src/charts/Format.ts"
import { Sparkline } from "../../../../src/charts/Sparkline.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	list: { display: "grid", gap: 0, margin: 0, padding: 0, listStyle: "none", inlineSize: "min(100%, 30rem)", fontSize: font.sm },
	row: {
		display: "grid",
		gridTemplateColumns: "minmax(0, 1fr) auto 5.5rem",
		alignItems: "center",
		gap: space.lg,
		paddingBlock: space.md,
		borderBottomWidth: 1,
		borderBottomStyle: "solid",
		borderBottomColor: color.line,
	},
	name: { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	value: { textAlign: "end", fontWeight: 600, fontVariantNumeric: "tabular-nums" },
})

const usd = { style: "currency", currency: "USD" } as const

// a reading a minute for a week, with a spike
const tenThousand = Array.from({ length: 10_000 }, (_, i) => (i === 6_420 ? 98 : 30 + 10 * Math.sin(i / 90) + ((i * 37) % 11)))

const metrics: ReadonlyArray<{ readonly id: string; readonly name: string; readonly values: ReadonlyArray<number | null>; readonly format?: typeof usd }> = [
	{ id: "none", name: "No readings yet", values: [null, null, null, null] },
	{ id: "one", name: "J", values: [1_284] },
	{ id: "flat", name: "Deploys, every day the same", values: Array.from({ length: 12 }, () => 0) },
	{ id: "gaps", name: "王秀英 · readings with gaps", values: [12, null, null, 14, 18, null, 9] },
	{ id: "huge", name: "Net revenue on the legacy annual enterprise agreement", values: [48_213_904_117, -12_400_000_000, 3_100_000_000, -880_000_000], format: usd },
	{ id: "many", name: "الحمل على المعالج", values: tenThousand },
]

// No readings, one, all the same, gaps, billions below zero, and 10,000 points.
export const SparklineWorstCase = <M>(h: Html.H<M>) =>
	h.ul.attrs(sx(styles.list)).children(
		metrics.map((metric) =>
			h.li.key(metric.id).attrs(sx(styles.row)).children(
				h.span.attrs({ dir: "auto", title: metric.name, ...sx(styles.name) }).children(metric.name),
				Sparkline(h, { values: metric.values, label: metric.name, format: metric.format, extremes: true }),
				h.span.attrs(sx(styles.value)).children(formatShort(metric.values.at(-1), metric.format)),
			)),
	)

export const example = { title: "Worst case" }
