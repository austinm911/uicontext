import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type Property, ValueView } from "../../../../src/kit/Property.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

// An empty value is quiet in a dense view and says what's missing in a side panel. `emptyAs` picks
// the quiet form per field; `labelEmpty` asks for the words.

const fields: ReadonlyArray<Property> = [
	{ key: "assignee", label: "Assignee", kind: "person", empty: "No assignee", options: [] },
	{ key: "priority", label: "Priority", kind: "select", empty: "No priority", emptyAs: "dash", options: [] },
	{ key: "estimate", label: "Estimate", kind: "number", empty: "No estimate" },
	{ key: "due", label: "Due", kind: "date", empty: "No due date", emptyAs: "label" },
]

const styles = stylex.create({
	table: { borderCollapse: "collapse", fontSize: font.sm },
	head: { paddingBlock: space.sm, paddingInline: space.md, color: color.muted, fontWeight: 500, textAlign: "start" },
	cell: {
		paddingBlock: space.sm,
		paddingInline: space.md,
		borderTopWidth: 1,
		borderTopStyle: "solid",
		borderTopColor: color.line,
	},
})

export const EmptyValues = <M>(h: Html.H<M>) =>
	h.table.attrs(sx(styles.table)).children(
		h.thead.children(
			h.tr.children(
				h.th.attrs({ scope: "col", ...sx(styles.head) }).children("Field"),
				h.th.attrs({ scope: "col", ...sx(styles.head) }).children("In a row"),
				h.th.attrs({ scope: "col", ...sx(styles.head) }).children("In a panel"),
			),
		),
		h.tbody.children(
			...fields.map((field) =>
				h.tr.key(field.key).children(
					h.th.attrs({ scope: "row", ...sx(styles.cell, styles.head) }).children(field.label),
					h.td.attrs(sx(styles.cell)).children(ValueView(h, { property: field, value: null })),
					h.td.attrs(sx(styles.cell)).children(ValueView(h, { property: field, value: null, labelEmpty: true })),
				),
			),
		),
	)

export const example = {
	title: "Empty values",
	description: "Quiet in a row (a faint ring, a dash or nothing) and in words in a panel.",
	order: 2,
}
