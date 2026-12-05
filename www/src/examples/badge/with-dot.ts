import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Badge } from "../../../../src/Badge.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ row: { display: "flex", flexWrap: "wrap", gap: space.md } })

export const Presence = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.row)).children(
		Badge(h, { tone: "success", dot: true, emphasis: "outline" }).children("Online"),
		Badge(h, { tone: "warning", dot: true, emphasis: "outline" }).children("Away until 3 PM"),
		Badge(h, { tone: "neutral", dot: true, emphasis: "outline" }).children("Offline"),
	)

export const example = { title: "With a dot", description: "`dot` adds a small mark in the tone's color, for a state.", order: 2 }
