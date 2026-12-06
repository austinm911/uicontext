import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Badge } from "../../../../src/Badge.ts"
import { Button } from "../../../../src/Button.ts"
import { PageHeader } from "../../../../src/PageHeader.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { christopher, germanLabel, longTitle, longUrl } from "../_shared/worst-case.ts"

const styles = stylex.create({
	rows: { display: "grid", gap: space.xxl, inlineSize: "min(100%, 26rem)" },
	crumbs: { display: "flex", flexWrap: "wrap", gap: space.xs, fontSize: font.sm, color: color.muted, overflowWrap: "anywhere" },
	facts: { margin: 0, display: "flex", flexWrap: "wrap", columnGap: space.lg, rowGap: space.xxs, fontSize: font.sm, color: color.muted },
})

// in a narrow column: a long title, a German compound and a URL with nowhere to break, a long owner,
// big counts and three actions; then "X" with nothing else, and an Arabic title right to left
export const PageHeaderWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.rows)).children(
		PageHeader(h, {
			title: longTitle,
			headingLevel: 2,
			breadcrumb: h.div.attrs(sx(styles.crumbs)).children(
				h.span.children("Northwind Industries Holdings"),
				h.span.attr("aria-hidden", "true").children("/"),
				h.span.children(germanLabel),
			),
			accessory: Badge(h, { tone: "warning", dot: true, emphasis: "outline" }).children("Waiting for the customer"),
			metadata: h.p.attrs(sx(styles.facts)).children(h.span.children(`Owner ${christopher.name}`), h.span.children("1,284,567 views"), h.span.children("Due 31 Dec 2031")),
			description: `Reported from ${longUrl}`,
			actions: [Button(h, { size: "sm" }).children("Subscribe"), Button(h, { size: "sm" }).children("Copy link"), Button(h, { size: "sm", tone: "primary" }).children("Assign to me")],
		}),
		PageHeader(h, { title: "X", headingLevel: 2 }),
		h.div.attr("dir", "rtl").children(
			PageHeader(h, {
				title: "تقرير الإيرادات الشهري حسب المنطقة",
				headingLevel: 2,
				description: "يتم تحديثه كل ساعة من دفتر الأستاذ.",
				actions: [Button(h, { size: "sm", tone: "primary" }).children("مشاركة")],
			}),
		),
	)

export const example = { title: "Worst case", uses: "badge" }
