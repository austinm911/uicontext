import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Gauge } from "../../../../src/charts/Gauge.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ row: { display: "flex", flexWrap: "wrap", justifyContent: "center", gap: space.xl } })

const ms = { style: "unit", unit: "millisecond" } as const
const latencyBands = [{ upTo: 250, tone: "good", label: "Within budget" }, { upTo: 320, tone: "warning", label: "Slow" }, { upTo: 400, tone: "danger", label: "Too slow" }] as const

// Past the top, below the floor, billions with no bands, a floor equal to the ceiling, a long label, and a tiny dial.
export const GaugeWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.row)).children(
		Gauge(h, { label: "p95 latency", value: 12_840, max: 400, format: ms, target: 250, bands: latencyBands }),
		Gauge(h, { label: "Net promoter score", value: -100, min: -40, max: 100, bands: [{ upTo: 0, tone: "danger", label: "Detractors lead" }, { upTo: 50, tone: "warning", label: "Fair" }, { upTo: 100, tone: "good", label: "Great" }] }),
		Gauge(h, { label: "Requests served this quarter", value: 48_213_904_117, max: 50_000_000_000, format: { style: "compact" } }),
		Gauge(h, { label: "Seats", value: 0, max: 0 }),
		Gauge(h, { label: "Error rate on the customer escalations notification dispatcher, EU west", value: 0.0071, max: 0.01, format: { style: "percent", digits: 2 }, bands: [{ upTo: 0.005, tone: "good", label: "Healthy" }, { upTo: 0.008, tone: "warning", label: "Close to breaching the service level objective" }, { upTo: 0.01, tone: "danger", label: "Breaching" }] }),
		Gauge(h, { label: "王秀英", value: 1, max: 3, size: 96 }),
	)

export const example = { title: "Worst case" }
