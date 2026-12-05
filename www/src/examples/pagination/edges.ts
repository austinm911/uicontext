import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Pagination } from "../../../../src/Pagination.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	rows: { display: "grid", gap: space.xl, inlineSize: "100%" },
	label: { fontSize: font.xs, color: color.faint, marginBlockEnd: space.sm },
	// a phone-width card: the numbered pages give way to "Page 412 of 6,420"
	narrow: { inlineSize: "min(100%, 320px)", padding: space.lg, borderWidth: 1, borderStyle: "dashed", borderColor: color.line, borderRadius: corner.control },
})

const Message = UiSchema.TaggedEnum({ RequestedPage: { key: Schema.String, page: Schema.Number } })

const cases = [
	{ key: "none", label: "No results", total: 0 },
	{ key: "one", label: "One page", total: 7 },
	{ key: "huge", label: "128,400 rows", total: 128400 },
] as const

export const PaginationEdges = Html.component({
	name: "PaginationEdges",
	model: Schema.Struct({ pages: Schema.Record(Schema.String, Schema.Number) }),
	message: Message,
}).make({
	init: () => ({ pages: { none: 1, one: 1, huge: 412, narrow: 412 } }),
	update: { RequestedPage: ($, { key, page }) => $.evolve({ pages: (pages) => ({ ...pages, [key]: page }) }) },
	view: (h, { pages }) =>
		h.div.attrs(sx(styles.rows)).children(
			cases.map((c) =>
				h.div.key(c.key).children(
					h.div.attrs(sx(styles.label)).children(c.label),
					Pagination(h, { page: pages[c.key] ?? 1, pageSize: 20, total: c.total, label: c.label, onPage: (page) => Message.RequestedPage({ key: c.key, page }) }),
				)),
			h.div.attrs(sx(styles.narrow)).children(
				h.div.attrs(sx(styles.label)).children("320px wide"),
				Pagination(h, { page: pages["narrow"] ?? 1, pageSize: 20, total: 128400, label: "Narrow", onPage: (page) => Message.RequestedPage({ key: "narrow", page }) }),
			),
		),
})

export const example = { title: "Edge cases", description: "No results, a single page, six-figure counts, and a narrow container.", order: 2, stage: "fill" }
