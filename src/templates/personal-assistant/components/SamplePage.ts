import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "../../../Sx.ts"
import { choice, color, font, radius, space } from "../../../tokens.stylex.ts"
import type { Page } from "../domain/Assistant.ts"

// The sample sites the assistant's browser shows: a mail inbox, a ledger invoice, a bank's
// transactions and a plain note, drawn from data so the preview is real text, not a picture. A real
// backend shows a live frame or a screenshot of the actual page, and this file goes away.

const narrow = "@container (max-width: 560px)"

const styles = stylex.create({
	site: { containerType: "inline-size", display: "flex", flexDirection: "column", minHeight: "100%", backgroundColor: color.panel, color: color.fg, fontSize: font.sm },
	// a site keeps its colour in both themes; its text takes the panel's, which contrasts with either
	bar: { display: "flex", alignItems: "center", gap: space.lg, minHeight: 44, paddingInline: space.lg, color: color.panel, fontWeight: 600 },
	mailBar: { backgroundColor: choice.blue },
	ledgerBar: { backgroundColor: choice.indigo },
	bankBar: { backgroundColor: choice.green },
	noteBar: { backgroundColor: choice.gray },
	fake: { flexGrow: 1, maxWidth: 280, height: 28, borderRadius: radius.md, backgroundColor: "rgb(255 255 255 / 0.18)" },
	mail: { display: "grid", gridTemplateColumns: { default: "minmax(180px, 34%) minmax(0, 1fr)", [narrow]: "minmax(0, 1fr)" }, flexGrow: 1 },
	list: { margin: 0, padding: 0, listStyle: "none", borderInlineEndWidth: 1, borderInlineEndStyle: "solid", borderInlineEndColor: color.line,
		display: { default: "block", [narrow]: "none" } },
	folder: { paddingInline: space.lg, paddingBlock: space.md, fontWeight: 600 },
	item: { display: "flex", flexDirection: "column", gap: 2, paddingInline: space.lg, paddingBlock: space.md, borderTopWidth: 1, borderTopStyle: "solid", borderTopColor: color.line },
	itemOpen: { backgroundColor: `color-mix(in srgb, ${choice.blue} 10%, transparent)`, boxShadow: `inset 3px 0 0 ${choice.blue}` },
	itemTop: { display: "flex", justifyContent: "space-between", gap: space.sm, fontWeight: 600 },
	itemMeta: { color: color.faint, fontSize: font.xs, fontWeight: 400, whiteSpace: "nowrap" },
	clip: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	muted: { color: color.muted },
	read: { display: "flex", flexDirection: "column", gap: space.lg, padding: space.xl, minWidth: 0 },
	h1: { margin: 0, fontSize: font.xl, fontWeight: 600, letterSpacing: "-0.01em", lineHeight: 1.25 },
	from: { display: "flex", alignItems: "center", gap: space.md, minWidth: 0 },
	initials: { display: "grid", placeItems: "center", flexShrink: 0, width: 36, height: 36, borderRadius: radius.full, backgroundColor: color.selected, fontWeight: 600, fontSize: font.xs },
	attach: { alignSelf: "flex-start", paddingInline: space.md, paddingBlock: space.sm, borderRadius: radius.md, borderWidth: 1, borderStyle: "solid", borderColor: color.line, fontWeight: 500 },
	p: { margin: 0, lineHeight: 1.6, maxWidth: "65ch" },
	table: { borderCollapse: "collapse", width: "min(100%, 26rem)", fontVariantNumeric: "tabular-nums" },
	th: { paddingBlock: space.md, paddingInline: space.lg, textAlign: "start", fontWeight: 400, color: color.muted, borderWidth: 1, borderStyle: "solid", borderColor: color.line, width: "40%" },
	td: { paddingBlock: space.md, paddingInline: space.lg, fontWeight: 600, borderWidth: 1, borderStyle: "solid", borderColor: color.line },
	doc: { display: "flex", flexDirection: "column", gap: space.xl, padding: space.xl },
	row: { display: "flex", justifyContent: "space-between", gap: space.lg, paddingBlock: space.md, borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line, fontVariantNumeric: "tabular-nums" },
	total: { fontWeight: 700, borderBottomWidth: 0 },
	badge: { alignSelf: "flex-start", paddingInline: space.md, paddingBlock: 2, borderRadius: radius.full, fontWeight: 600, fontSize: font.xs,
		color: choice.red, backgroundColor: `color-mix(in srgb, ${choice.red} 12%, transparent)` },
	badgePaid: { color: choice.green, backgroundColor: `color-mix(in srgb, ${choice.green} 12%, transparent)` },
	meta: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(8rem, 1fr))", gap: space.lg },
	lit: { paddingInline: space.md, marginInline: `calc(-1 * ${space.md})`, backgroundColor: "light-dark(#fef3c7, #422006)", boxShadow: `inset 3px 0 0 ${choice.yellow}` },
	plus: { color: choice.green, fontWeight: 600 },
})

const initials = (name: string) => name.split(/\s+/u).map((w) => w[0] ?? "").join("").slice(0, 2).toUpperCase()

export const SamplePage = <M>(h: Html.H<M>, page: Page) => {
	switch (page._tag) {
		case "Mail":
			return h.div.attrs(sx(styles.site)).children(
				h.div.attrs(sx(styles.bar, styles.mailBar)).children("Mail", h.span.attrs({ "aria-hidden": "true", ...sx(styles.fake) })),
				h.div.attrs(sx(styles.mail)).children(
					h.ul.attrs(sx(styles.list)).children(
						h.li.key("folder").attrs(sx(styles.folder)).children(page.folder),
						page.messages.map((m) => h.li.key(m.id).attrs(sx(styles.item, m.id === "open" && styles.itemOpen)).children(
							h.span.attrs(sx(styles.itemTop)).children(h.span.attrs(sx(styles.clip)).children(m.from), h.span.attrs(sx(styles.itemMeta)).children(m.date)),
							h.span.attrs(sx(styles.clip)).children(m.subject),
							h.span.attrs(sx(styles.clip, styles.muted)).children(m.preview),
						)),
					),
					h.article.attrs(sx(styles.read)).children(
						h.h1.attrs(sx(styles.h1)).children(page.open.subject),
						h.div.attrs(sx(styles.from)).children(
							h.span.attrs({ "aria-hidden": "true", ...sx(styles.initials) }).children(initials(page.open.from)),
							h.div.children(h.div.children(h.strong.children(page.open.from)), h.div.attrs(sx(styles.muted)).children(page.open.address)),
						),
						page.open.attachment !== undefined && h.span.attrs(sx(styles.attach)).children(page.open.attachment),
						h.p.attrs(sx(styles.p)).children(page.open.body[0] ?? ""),
						page.open.table.length > 0 && h.table.attrs(sx(styles.table)).children(h.tbody.children(page.open.table.map((r) =>
							h.tr.key(r.label).children(h.th.attrs({ scope: "row", ...sx(styles.th) }).children(r.label), h.td.attrs(sx(styles.td)).children(r.value))))),
						page.open.body.slice(1).map((line, i) => h.p.key(`b${i}`).attrs(sx(styles.p)).children(line)),
					),
				),
			)
		case "Invoice":
			return h.div.attrs(sx(styles.site)).children(
				h.div.attrs(sx(styles.bar, styles.ledgerBar)).children("Ledger", h.span.attrs({ "aria-hidden": "true", ...sx(styles.fake) })),
				h.div.attrs(sx(styles.doc)).children(
					h.h1.attrs(sx(styles.h1)).children(`Invoice ${page.number}`),
					h.span.attrs(sx(styles.badge, page.tone === "paid" && styles.badgePaid)).children(page.status),
					h.div.attrs(sx(styles.meta)).children(
						h.div.children(h.div.attrs(sx(styles.muted)).children("Customer"), h.strong.children(page.customer)),
						h.div.children(h.div.attrs(sx(styles.muted)).children("Issued"), h.strong.children(page.issued)),
						h.div.children(h.div.attrs(sx(styles.muted)).children("Due"), h.strong.children(page.due)),
					),
					h.div.children(
						page.lines.map((line) => h.div.key(line.label).attrs(sx(styles.row)).children(h.span.children(line.label), h.span.children(line.amount))),
						h.div.attrs(sx(styles.row, styles.total)).children(h.span.children(page.tone === "paid" ? "Balance due" : "Total"), h.span.children(page.total)),
					),
				),
			)
		case "Bank":
			return h.div.attrs(sx(styles.site)).children(
				h.div.attrs(sx(styles.bar, styles.bankBar)).children("Bank", h.span.attrs({ "aria-hidden": "true", ...sx(styles.fake) })),
				h.div.attrs(sx(styles.doc)).children(
					h.h1.attrs(sx(styles.h1)).children(page.account),
					h.div.children(page.rows.map((row) => h.div.key(row.id).attrs(sx(styles.row, row.lit === true && styles.lit)).children(
						h.span.children(h.span.attrs(sx(styles.muted)).children(`${row.date}  `), row.text),
						h.span.attrs(sx(row.amount.startsWith("+") && styles.plus)).children(row.amount),
					))),
				),
			)
		case "Note":
			return h.div.attrs(sx(styles.site)).children(
				h.div.attrs(sx(styles.bar, styles.noteBar)).children(page.title),
				h.div.attrs(sx(styles.doc)).children(page.lines.map((line, i) => h.p.key(`l${i}`).attrs(sx(styles.p)).children(line))),
			)
	}
}
