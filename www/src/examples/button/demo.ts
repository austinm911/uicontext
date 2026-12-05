import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Button } from "../../../../src/Button.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.md, justifyItems: "start" },
	// a row per emphasis; on a narrow screen its buttons wrap under the label
	row: { display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: space.md, rowGap: space.sm },
	label: { inlineSize: "4.5rem", color: color.muted, fontSize: font.sm },
})

const tones = ["neutral", "accent", "danger", "success"] as const
const emphases = ["solid", "soft", "outline", "ghost"] as const
const names = { neutral: "Archive", accent: "Publish", danger: "Delete", success: "Approve" } as const

// every tone in every emphasis: solid for the main action, ghost for the quietest
export const ToneGrid = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(emphases.map((emphasis) =>
		h.div.key(emphasis).attrs(sx(styles.row)).children(
			h.span.attrs(sx(styles.label)).children(emphasis),
			...tones.map((tone) => Button(h, { tone, emphasis, size: "sm" }).key(`${emphasis}-${tone}`).children(names[tone])),
		)))

export const example = { title: "Tones and emphasis" }
