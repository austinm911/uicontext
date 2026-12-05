import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { SparkBars } from "../../../../src/charts/SparkBars.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	card: { display: "grid", gap: space.sm, inlineSize: "min(100%, 20rem)", padding: space.lg, borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel },
	label: { margin: 0, fontSize: font.sm, color: color.muted },
	value: { margin: 0, fontSize: font.xl, fontWeight: 600, fontVariantNumeric: "tabular-nums" },
	hint: { margin: 0, fontSize: font.xs, color: color.muted },
})

// signups an hour since midnight, filling the card's width; the busiest hour is the one picked out
const hours = [2, 1, 0, 0, 1, 3, 9, 18, 31, 42, 38, 35, 44, 51, 47, 40, 36, 29, null, null, null, null, null, null]
const busiest = hours.indexOf(Math.max(...hours.map((v) => v ?? 0)))

export const SignupsToday = <M>(h: Html.H<M>) =>
	h.section.attrs(sx(styles.card)).children(
		h.p.attrs(sx(styles.label)).children("Signups today"),
		h.p.attrs(sx(styles.value)).children("427"),
		SparkBars(h, { label: "Signups an hour, today", values: hours, width: "fill", height: 40, highlight: busiest, color: 3 }),
		h.p.attrs(sx(styles.hint)).children("Busiest at 13:00 · 51 signups"),
	)

export const example = { title: "Across a stat card", description: "`width: \"fill\"` takes the card's width; hours still to come are null. `highlight` picks out the busiest.", order: 1 }
