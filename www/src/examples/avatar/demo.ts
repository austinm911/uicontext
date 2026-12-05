import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Avatar } from "../../../../src/Avatar.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { ada, ben, mira, sam, scout } from "../_shared/people.ts"

const styles = stylex.create({
	rows: { display: "grid", gap: space.xl },
	row: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.xl },
	label: { inlineSize: "5.5rem", color: color.muted, fontSize: font.sm },
})

const labels: Record<string, string> = { ada: "Online", mira: "Initials", scout: "Agent", ben: "Away", sam: "Offline" }

const sizes = ["xs", "sm", "md", "lg", "xl"] as const

// a picture, initials when there's none, the agent mark, and a presence dot on each
export const AvatarSizes = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.rows)).children(
		[ada, mira, scout, ben, sam].map((person) =>
			h.div.key(person.id).attrs(sx(styles.row)).children(
				h.span.attrs(sx(styles.label)).children(labels[person.id] ?? ""),
				...sizes.map((size) => Avatar(h, { ...person, key: `${person.id}-${size}`, size })),
			)),
	)

export const example = { title: "Sizes" }
