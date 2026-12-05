import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { AvatarGroup } from "../../../../src/Avatar.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { ada, workspace, worstPeople } from "../_shared/people.ts"

const styles = stylex.create({
	rows: { display: "grid", gap: space.xl },
	row: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.xl },
	label: { inlineSize: "7rem", color: color.muted, fontSize: font.sm },
})

const cases = [
	{ key: "one", label: "One person", group: { label: "Assignee", people: [ada] } },
	{ key: "hard", label: "Hard names", group: { label: "Editors", people: worstPeople, max: 6 } },
	{ key: "big", label: "1,284 members", group: { label: "Workspace", people: workspace, max: 5, size: "lg" as const } },
	{ key: "count", label: "Count only", group: { label: "Watching", people: workspace.slice(0, 18), max: 3, size: "xs" as const, static: true } },
]

export const AvatarGroupEdges = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.rows)).children(
		cases.map(({ key, label, group }) =>
			h.div.key(key).attrs(sx(styles.row)).children(
				h.span.attrs(sx(styles.label)).children(label),
				AvatarGroup(h, { key, props: group }),
			)),
	)

export const example = {
	title: "Edge cases",
	description: "One person, names that break layouts and a picture that fails to load, a workspace of 1,284 whose list shows the first 50, and a count with no list.",
	order: 1,
}
