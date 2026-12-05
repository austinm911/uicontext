import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Gauge } from "../../../../src/charts/Gauge.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ row: { display: "flex", flexWrap: "wrap", justifyContent: "center", gap: space.xl } })

const ms = { style: "unit", unit: "millisecond" } as const

// a service's health at a glance: latency against its budget, error rate against the SLO, CPU load
export const ServiceHealth = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.row)).children(
		Gauge(h, {
			label: "p95 latency",
			value: 182,
			max: 400,
			format: ms,
			target: 250,
			bands: [{ upTo: 250, tone: "good", label: "Within budget" }, { upTo: 320, tone: "warning", label: "Slow" }, { upTo: 400, tone: "danger", label: "Too slow" }],
		}),
		Gauge(h, {
			label: "Error rate",
			value: 0.0071,
			max: 0.01,
			format: { style: "percent", digits: 2 },
			bands: [{ upTo: 0.005, tone: "good", label: "Healthy" }, { upTo: 0.008, tone: "warning", label: "Near the SLO" }, { upTo: 0.01, tone: "danger", label: "Breaching" }],
		}),
		Gauge(h, {
			label: "CPU",
			value: 0.93,
			max: 1,
			format: { style: "percent", digits: 0 },
			bands: [{ upTo: 0.7, tone: "good", label: "OK" }, { upTo: 0.85, tone: "warning", label: "Busy" }, { upTo: 1, tone: "danger", label: "Saturated" }],
		}),
	)

export const example = { title: "Service health" }
