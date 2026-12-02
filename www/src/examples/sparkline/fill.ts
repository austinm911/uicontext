import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Sparkline } from "../../../../src/charts/Sparkline.ts"
import { sx } from "../../../../src/Sx.ts"
import { latency } from "../_shared/metrics.ts"

const styles = stylex.create({ frame: { inlineSize: "100%", resize: "horizontal", overflow: "hidden", minInlineSize: 120, maxInlineSize: "100%" } })

const p50 = (latency[0]?.points ?? []).map((p) => p.y)

// Stretched to its container with a soft fill. Drag the corner: the line stays sharp at any width.
export const WideSparkline = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		Sparkline(h, { values: p50, label: "p50 latency, last 24 hours", format: { style: "unit", unit: "millisecond" }, width: "fill", height: 48, area: true }),
	)

export const example = { title: "Fill the width", description: "Stretches with its container and keeps a crisp line.", stage: "fill" }
