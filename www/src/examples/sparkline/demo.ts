import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { formatShort } from "../../../../src/charts/Format.ts"
import { Sparkline } from "../../../../src/charts/Sparkline.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { latency, mrr, signupsByPlan } from "../_shared/metrics.ts"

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

const total = (i: number) => (mrr.reduce((sum, s) => sum + (s.points[i]?.y ?? 0), 0))
const revenue = mrr[0]?.points.map((_, i) => total(i)) ?? []
const signups = signupsByPlan[0]?.points.map((_, i) => signupsByPlan.reduce((sum, s) => sum + (s.points[i]?.y ?? 0), 0)) ?? []
const p95 = (latency[1]?.points ?? []).filter((_, i) => i % 12 === 0).map((p) => p.y)

// Each metric's last twelve readings beside its latest value. The dot marks the latest; the small
// gray dots the lowest and highest.
export const MetricRows = <M>(h: Html.H<M>) =>
	h.ul.attrs(sx(styles.list)).children(
		...[
			{ id: "mrr", name: "Recurring revenue", values: revenue, text: formatShort(revenue.at(-1), { style: "currency", currency: "USD" }) },
			{ id: "signups", name: "Weekly signups", values: signups, text: formatShort(signups.at(-1)) },
			{ id: "p95", name: "p95 latency, hourly", values: p95, text: `${p95.at(-1) ?? "—"} ms`, color: 2 as const },
		].map((metric) =>
			h.li.key(metric.id).attrs(sx(styles.row)).children(
				h.span.attrs(sx(styles.name)).children(metric.name),
				Sparkline(h, { values: metric.values, label: metric.name, extremes: true, color: metric.color }),
				h.span.attrs(sx(styles.value)).children(metric.text),
			),
		),
	)

export const example = { title: "Beside a value" }
