import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ColorDot } from "../../../../src/ColorDot.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longTitle } from "../_shared/worst-data.ts"

// the colors people really pick: white on a pale page, black on a dark one, a see-through one, a
// color a light theme washes out, and long, German, Chinese and Arabic names beside them
const styles = stylex.create({
	list: { display: "grid", gap: space.sm, inlineSize: "min(100%, 240px)", margin: 0, padding: 0, listStyle: "none" },
	row: { display: "flex", alignItems: "center", gap: space.sm, fontSize: font.sm, color: color.fg },
	name: { flexGrow: 1, minInlineSize: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	count: { color: color.muted, fontVariantNumeric: "tabular-nums" },
})

const projects = [
	{ id: "white", name: longTitle, color: "#ffffff", open: 10_000, shape: "dot" as const },
	{ id: "black", name: germanLabel, color: "#000000", open: 1_284, shape: "square" as const },
	{ id: "clear", name: "Archived", color: "rgb(124 58 237 / 0.15)", open: 0, shape: "dot" as const },
	{ id: "yellow", name: "🟡 Onboarding", color: "oklch(97% 0.05 100)", open: 1, shape: "dot" as const },
	{ id: "cjk", name: "移动应用", color: "#0891b2", open: 41, shape: "ring" as const },
	{ id: "rtl", name: "تقويم العمل", color: "#16a34a", open: 7, shape: "square" as const },
]

export const ColorDotWorstCase = <M>(h: Html.H<M>) =>
	h.ul.attrs({ "aria-label": "Projects", ...sx(styles.list) }).children(
		projects.map((p) =>
			h.li.key(p.id).attrs(sx(styles.row)).children(
				ColorDot(h, { color: p.color, shape: p.shape }),
				h.span.attrs({ dir: "auto", ...sx(styles.name) }).children(p.name),
				h.span.attrs(sx(styles.count)).children(p.open.toLocaleString("en-US")),
			)),
	)

export const example = { title: "Worst case" }
