import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ProgressRing, RadialChart } from "../../../../src/charts/Radial.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	root: { display: "grid", gap: space.xxl, justifyItems: "center", inlineSize: "100%" },
	row: { display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: space.xxl },
})

// Nothing done, twelve times over the limit, billions, a limit of zero, a tiny ring, and long ring names.
export const ProgressRingWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.root)).children(
		h.div.attrs(sx(styles.row)).children(
			ProgressRing(h, { label: "Onboarding checklist", value: 0, max: 5, caption: "done", size: 112 }),
			ProgressRing(h, { label: "Storage", value: 1_284, max: 100, format: { style: "unit", unit: "gigabyte" }, caption: "of 100 GB", size: 112 }),
			ProgressRing(h, { label: "Annual revenue goal for customers on the legacy enterprise agreement", value: 48_213_904_117, max: 50_000_000_000, format: { style: "currency", currency: "USD" }, caption: "of the goal for customers on the legacy enterprise agreement", size: 112 }),
			ProgressRing(h, { label: "Seats", value: 3, max: 0, caption: "of seats", size: 112 }),
			ProgressRing(h, { label: "🦊", value: 1, max: 3, size: 24 }),
		),
		RadialChart(h, {
			label: "Plan limits this month",
			rings: [
				{ id: "runs", label: "Workflow runs triggered by Benachrichtigungseinstellungen", value: 10_000, max: 10_000 },
				{ id: "seats", label: "王秀英", value: 0, max: 50 },
				{ id: "storage", label: "التخزين", value: 312, max: 250 },
				{ id: "one", label: "J", value: 1, max: 1_284 },
			],
		}),
	)

export const example = { title: "Worst case" }
