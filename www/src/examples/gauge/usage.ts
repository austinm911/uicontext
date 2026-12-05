import type { Html } from "effect/ui/html"
import { Gauge } from "../../../../src/charts/Gauge.ts"

export const Storage = <M>(h: Html.H<M>) =>
	Gauge(h, { label: "Disk", value: 0.62, max: 1, format: { style: "percent" }, bands: [{ upTo: 0.8, tone: "good", label: "OK" }, { upTo: 1, tone: "danger", label: "Nearly full" }] })
