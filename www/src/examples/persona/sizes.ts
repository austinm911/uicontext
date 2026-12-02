import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { PersonaAvatar } from "../../../../src/kit/Persona.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "Sizes",
	description: "16 and 20 for trees and headers, 32 for lists, 44 for a phone's pinned row, 96 for a new agent's preview.",
	order: 3,
}

const styles = stylex.create({ row: { display: "flex", alignItems: "flex-end", justifyContent: "center", gap: space.xl } })

export const Sizes = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.row)).children((["xs", "sm", "md", "lg", "xl"] as const).map((size) =>
		PersonaAvatar(h, { persona: { shape: "cloud", color: "green" }, size }).key(size)))
