import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Pagination } from "../../../../src/Pagination.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { display: "grid", gap: space.lg, inlineSize: "min(100%, 44rem)" },
	list: {
		margin: 0,
		padding: 0,
		listStyle: "none",
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
		// a short last page keeps the list's height, so the bar below doesn't jump; a long one scrolls
		minBlockSize: "calc(5 * 41px)",
		maxBlockSize: "calc(8 * 41px)",
		overflowY: "auto",
		overscrollBehavior: "contain",
	},
	row: {
		display: "flex",
		gap: space.lg,
		alignItems: "center",
		blockSize: 40,
		paddingInline: space.xl,
		borderBlockEndWidth: 1,
		borderBlockEndStyle: "solid",
		borderBlockEndColor: color.line,
		fontSize: font.sm,
	},
	id: { flexShrink: 0, inlineSize: "5.5rem", color: color.muted, fontVariantNumeric: "tabular-nums" },
	title: { minInlineSize: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: color.fg },
})

const TOTAL = 1284
const titles = ["Card declined when retrying payment", "VAT shown twice on EU invoices", "Wallet button missing on tablets", "Export to CSV drops the last row", "Search ignores accents in names", "Invite email lands in spam"]

const Message = UiSchema.TaggedEnum({ RequestedPage: { page: Schema.Number }, RequestedPageSize: { pageSize: Schema.Number, page: Schema.Number } })

export const IssuePages = Html.component({
	name: "IssuePages",
	model: Schema.Struct({ page: Schema.Number, pageSize: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ page: 1, pageSize: 5 }),
	update: {
		RequestedPage: ($, { page }) => $.evolve({ page }),
		RequestedPageSize: ($, { pageSize, page }) => $.evolve({ pageSize, page }),
	},
	view: (h, { page, pageSize }) => {
		const start = (page - 1) * pageSize
		const rows = Array.from({ length: Math.max(0, Math.min(pageSize, TOTAL - start)) }, (_, i) => start + i + 1)
		return h.div.attrs(sx(styles.wrap)).children(
			h.ul.attrs({ "aria-label": "Issues", ...sx(styles.list) }).children(
				rows.map((n) =>
					h.li.key(String(n)).attrs(sx(styles.row)).children(
						h.span.attrs(sx(styles.id)).children(`ENG-${TOTAL - n + 1}`),
						h.span.attrs(sx(styles.title)).children(titles[n % titles.length]),
					)),
			),
			Pagination(h, {
				page,
				pageSize,
				total: TOTAL,
				noun: ["issue", "issues"],
				pageSizes: [5, 20, 50, 100],
				onPage: (next) => Message.RequestedPage({ page: next }),
				onPageSize: (size, next) => Message.RequestedPageSize({ pageSize: size, page: next }),
			}),
		)
	},
})

export const example = {
	title: "Issues",
	description: "1,284 issues: the first and last pages stay in reach. Changing the page size keeps the first row you were reading on screen.",
	stage: "fill",
}
