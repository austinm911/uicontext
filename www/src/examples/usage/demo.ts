import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { UsageMeter } from "../../../../src/kit/Usage.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 44rem)", display: "flex", flexDirection: "column", gap: space.lg, containerType: "inline-size" },
	period: { display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: space.sm, margin: 0, fontSize: font.sm, color: color.muted },
	strong: { color: color.fg, fontWeight: 600 },
	grid: { display: "grid", gridTemplateColumns: { default: "1fr 1fr", "@container (max-width: 520px)": "1fr" }, gap: space.xl },
})

export const BillingPeriod = Html.component({
	name: "BillingPeriod",
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) =>
		h.section.attrs({ "aria-label": "Usage this billing period", ...sx(styles.frame) }).children(
			h.p.attrs(sx(styles.period)).children(
				h.span.children(h.span.attrs(sx(styles.strong)).children("Team plan"), " · Nov 1 – Nov 30"),
				h.span.children("Renews Dec 1"),
			),
			h.div.attrs(sx(styles.grid)).children(
				UsageMeter(h, { label: "Tasks", used: 18_420, limit: 20_000, unit: "tasks", period: "this period", resets: "Resets Dec 1", atLimit: "Runs pause until Dec 1. Running work finishes." }),
				UsageMeter(h, { label: "AI credits", used: 2_150, limit: 5_000, unit: "credits", period: "this period", held: 140 }),
				UsageMeter(h, { label: "Seats", used: 12, limit: 12, unit: "seats", atLimit: "New members join as guests until a seat frees up." }),
				UsageMeter(h, { label: "Storage", used: 41, limit: 100, unit: "GB" }),
				UsageMeter(h, { label: "Webhook calls", used: 1_284_330, limit: null, unit: "calls", period: "this period" }),
			),
		),
})

export const example = {
	title: "A billing period",
	description: "Each meter says how much is used of what, when it resets, and what happens at the limit; near and at the limit read in words, not only color.",
}
