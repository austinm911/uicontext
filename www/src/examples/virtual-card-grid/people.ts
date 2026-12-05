import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Avatar } from "../../../../src/Avatar.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"
import { VirtualCardGrid } from "../../../../src/VirtualCardGrid.ts"

const styles = stylex.create({
	wrap: { inlineSize: "100%" },
	card: {
		display: "grid",
		gridTemplateColumns: "auto minmax(0, 1fr)",
		alignItems: "center",
		gap: space.md,
		blockSize: "100%",
		boxSizing: "border-box",
		paddingInline: space.md,
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
	},
	text: { display: "grid", gap: space.xxs, minInlineSize: 0 },
	name: { fontSize: font.sm, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	role: { fontSize: font.xs, color: color.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
})

const first = ["Ada", "Priya", "Kenji", "Tomás", "Amara", "Lena", "Omar", "Sofia", "Wei", "Noah", "Ines", "Ravi"]
const last = ["Okafor", "Raman", "Watanabe", "García", "Nwosu", "Fischer", "Haddad", "Rossi", "Chen", "Kim", "Silva", "Patel"]
const roles = ["Engineering", "Design", "Sales", "Support", "Finance", "Marketing", "Data", "Legal"]
const person = (i: number) => ({
	name: `${first[i % first.length]} ${last[Math.floor(i / first.length) % last.length]}`,
	role: `${roles[i % roles.length]} · ${["Lisbon", "Berlin", "Toronto", "Singapore"][i % 4]}`,
})

const Message = UiSchema.TaggedEnum({ Resized: { width: Schema.Number } })

// a company directory of 1,200 people, in short cards
export const Directory = Html.component({
	name: "Directory",
	model: Schema.Struct({ width: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ width: 0 }),
	update: { Resized: ($, { width }) => $.evolve({ width }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			VirtualCardGrid(h, {
				key: "people",
				label: "People",
				count: 1_200,
				width: model.width,
				onResize: (width) => Message.Resized({ width }),
				minWidth: 220,
				rowHeight: 76,
				height: "360px",
				item: (i) => {
					const p = person(i)
					return h.div.attrs(sx(styles.card)).children(
						Avatar(h, { id: String(i), name: p.name, size: "md", decorative: true }),
						h.div.attrs(sx(styles.text)).children(h.span.attrs(sx(styles.name)).children(p.name), h.span.attrs(sx(styles.role)).children(p.role)),
					)
				},
			}),
		),
})

export const example = {
	title: "A company directory",
	description: "Short rows with `rowHeight: 76`; columns at least `minWidth` wide fill the space.",
	order: 1,
	uses: "avatar",
}
