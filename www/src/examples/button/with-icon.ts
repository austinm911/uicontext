import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Button } from "../../../../src/Button.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: space.md },
	icon: { flexShrink: 0 },
})

/** A 16px stroke icon that takes the button's text color. */
const icon = <M>(h: Html.H<M>, d: string) =>
	h.svg.attrs({
		...sx(styles.icon),
		viewBox: "0 0 24 24", width: "16", height: "16", fill: "none", stroke: "currentColor",
		"stroke-width": "1.75", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true",
	}).children(h.path.attr("d", d))

const plus = "M12 5v14M5 12h14"
const upload = "M12 15V3m0 0-4 4m4-4 4 4M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"
const trash = "M4 7h16M10 11v6m4-6v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"

export const ButtonsWithIcons = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.row)).children(
		Button(h, { tone: "primary" }).children(icon(h, plus), "New issue"),
		Button(h).children(icon(h, upload), "Import CSV"),
		Button(h, { tone: "danger" }).children(icon(h, trash), "Delete view"),
	)

export const example = { title: "With an icon", description: "An icon before the label. It's decorative, so the label names the button.", order: 2 }
