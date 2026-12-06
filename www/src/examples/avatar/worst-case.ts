import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Avatar, type AvatarPerson } from "../../../../src/Avatar.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { worstPeople } from "../_shared/people.ts"

const styles = stylex.create({
	rows: { display: "grid", gap: space.lg },
	row: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.xl },
	label: { inlineSize: "14rem", maxInlineSize: "100%", color: color.muted, fontSize: font.sm, overflowWrap: "anywhere" },
})

const people: ReadonlyArray<AvatarPerson> = [
	...worstPeople,
	{ id: "layla", name: "ليلى عبد الله", presence: "dnd" },
	{ id: "lower", name: "bartholomew.fitzgerald", presence: "offline" },
]

const sizes = ["xs", "sm", "md", "lg", "xl"] as const

// long and one-letter names, emoji, Chinese, Vietnamese, Arabic, a handle with no space, a picture that never loads, an agent
export const AvatarWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.rows)).children(
		people.map((person) =>
			h.div.key(person.id).attrs(sx(styles.row)).children(
				h.span.attrs({ dir: "auto", ...sx(styles.label) }).children(person.name),
				...sizes.map((size) => Avatar(h, { ...person, key: `${person.id}-${size}`, size })),
			)),
	)

export const example = { title: "Worst case" }
