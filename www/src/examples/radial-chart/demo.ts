import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ProgressRing } from "../../../../src/charts/Radial.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ row: { display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: space.xxl } })

// Seats on the plan, the quarter's revenue goal, and storage past its limit, where the ring turns the
// warning color.
export const PlanRings = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.row)).children(
		ProgressRing(h, { label: "Seats used", value: 72, max: 100, caption: "of seats", size: 112 }),
		ProgressRing(h, { label: "Quarterly revenue goal", value: 2_140_000, max: 3_000_000, format: { style: "currency", currency: "USD" }, caption: "of goal", size: 112, color: 6 }),
		ProgressRing(h, { label: "Storage", value: 118, max: 100, format: { style: "unit", unit: "gigabyte" }, caption: "of 100 GB", size: 112 }),
		ProgressRing(h, { label: "Onboarding checklist", value: 3, max: 5, size: 40 }),
	)

export const example = { title: "Progress toward goals" }
