import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ColorDot } from "../../../../src/ColorDot.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	list: { display: "grid", gap: space.sm, inlineSize: "min(100%, 18rem)", margin: 0, padding: 0, listStyle: "none" },
	row: { display: "flex", alignItems: "center", gap: space.sm, fontSize: font.sm, color: color.fg },
	name: { flexGrow: 1, minInlineSize: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	count: { color: color.muted, fontVariantNumeric: "tabular-nums" },
})

// projects in an issue tracker's sidebar, each in the color its team picked, pale ones included
const projects = [
	{ id: "mob", name: "Mobile app", color: "#7c3aed", open: 41 },
	{ id: "bil", name: "Billing migration", color: "#ea580c", open: 18 },
	{ id: "dsn", name: "Design system", color: "#0891b2", open: 7 },
	{ id: "onb", name: "Onboarding", color: "#fde68a", open: 23 },
	{ id: "inf", name: "Infrastructure and on-call rotation", color: "#e5e7eb", open: 5 },
]

export const ProjectList = <M>(h: Html.H<M>) =>
	h.ul.attrs({ "aria-label": "Projects", ...sx(styles.list) }).children(
		projects.map((p) =>
			h.li.key(p.id).attrs(sx(styles.row)).children(
				ColorDot(h, { color: p.color }),
				h.span.attrs({ dir: "auto", ...sx(styles.name) }).children(p.name),
				h.span.attrs(sx(styles.count)).children(String(p.open)),
			)),
	)

export const example = { title: "Projects by color" }
