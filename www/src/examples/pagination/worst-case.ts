import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Pagination } from "../../../../src/Pagination.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	rows: { display: "grid", gap: space.xl, inlineSize: "100%" },
	label: { fontSize: font.xs, color: color.faint, marginBlockEnd: space.sm },
	narrow: { inlineSize: "min(100%, 320px)", padding: space.lg, borderWidth: stroke.hairline, borderStyle: "dashed", borderColor: color.line, borderRadius: corner.control },
})

const Message = UiSchema.TaggedEnum({
	RequestedPage: { key: Schema.String, page: Schema.Number },
	RequestedPageSize: { key: Schema.String, pageSize: Schema.Number, page: Schema.Number },
})

// no rows, one row with a singular noun, a German noun with nowhere to break, twelve million rows
// deep in the middle, a cursor with no total, and the same twelve million at a phone's width
const cases = [
	{ key: "none", label: "No rows", total: 0, noun: ["invoice", "invoices"] },
	{ key: "one", label: "One row", total: 1, noun: ["invoice", "invoices"] },
	{ key: "german", label: "German noun", total: 1284, noun: ["Benachrichtigungseinstellung", "Benachrichtigungseinstellungen"] },
	{ key: "huge", label: "12,345,678 rows", total: 12_345_678, noun: ["event", "events"] },
	{ key: "cursor", label: "No total", total: null, noun: ["log line", "log lines"] },
] as const

export const PaginationWorstCase = Html.component({
	name: "PaginationWorstCase",
	model: Schema.Struct({ pages: Schema.Record(Schema.String, Schema.Number), sizes: Schema.Record(Schema.String, Schema.Number) }),
	message: Message,
}).make({
	init: () => ({ pages: { none: 1, one: 1, german: 3, huge: 123_457, cursor: 9_999, narrow: 123_457 }, sizes: {} }),
	update: {
		RequestedPage: ($, { key, page }) => $.evolve({ pages: (pages) => ({ ...pages, [key]: page }) }),
		RequestedPageSize: ($, { key, pageSize, page }) =>
			$.evolve({ pages: (pages) => ({ ...pages, [key]: page }), sizes: (sizes) => ({ ...sizes, [key]: pageSize }) }),
	},
	view: (h, { pages, sizes }) =>
		h.div.attrs(sx(styles.rows)).children(
			cases.map((c) =>
				h.div.key(c.key).children(
					h.div.attrs(sx(styles.label)).children(c.label),
					Pagination(h, {
						page: pages[c.key] ?? 1,
						pageSize: sizes[c.key] ?? 100,
						total: c.total,
						hasMore: c.total === null,
						noun: c.noun,
						label: c.label,
						pageSizes: [20, 100, 1000],
						onPage: (page) => Message.RequestedPage({ key: c.key, page }),
						onPageSize: (pageSize, page) => Message.RequestedPageSize({ key: c.key, pageSize, page }),
					}),
				)),
			h.div.attrs(sx(styles.narrow)).children(
				h.div.attrs(sx(styles.label)).children("320px wide"),
				Pagination(h, { page: pages["narrow"] ?? 1, pageSize: 100, total: 12_345_678, noun: ["event", "events"], label: "Narrow", onPage: (page) => Message.RequestedPage({ key: "narrow", page }) }),
			),
		),
})

export const example = { title: "Worst case", stage: "fill" }
