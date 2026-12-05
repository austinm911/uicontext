import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Badge } from "../../../../src/Badge.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	rows: { display: "grid", gap: space.lg },
	row: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.md },
	label: { inlineSize: "4.5rem", color: color.muted, fontSize: font.sm },
})

const tones = [
	["neutral", "Draft"],
	["info", "In review"],
	["success", "Shipped"],
	["warning", "Over budget"],
	["danger", "Blocked"],
	["accent", "New"],
] as const

// soft for labels in a list, outline beside quiet text, solid for what must stand out
export const BadgeTones = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.rows)).children(
		(["soft", "outline", "solid"] as const).map((emphasis) =>
			h.div.key(emphasis).attrs(sx(styles.row)).children(
				h.span.attrs(sx(styles.label)).children(emphasis),
				...tones.map(([tone, label]) => Badge(h, { tone, emphasis }).key(tone).children(label)),
			)),
	)

export const example = { title: "Tones and emphasis" }
