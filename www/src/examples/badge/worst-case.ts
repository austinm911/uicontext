import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Badge } from "../../../../src/Badge.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail } from "../_shared/worst-data.ts"

// a narrow column: a German compound and an address with nowhere to break, a long state, money,
// counts of 0, 1 and 10,000, emoji, Chinese and Arabic
const styles = stylex.create({
	column: { display: "grid", gap: space.sm, justifyItems: "start", inlineSize: "min(100%, 220px)" },
	list: { display: "grid", gap: space.xs, inlineSize: "100%", margin: 0, padding: 0, listStyle: "none" },
	item: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.md, minInlineSize: 0, fontSize: font.sm, color: color.fg },
})

const counts = [
	{ name: "Failed runs", count: 10_000 },
	{ name: "Mentions", count: 1 },
	{ name: "Drafts", count: 0 },
]

export const BadgeWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.column)).children(
		Badge(h, { tone: "warning", dot: true, emphasis: "outline" }).children(germanLabel),
		Badge(h, { tone: "info" }).children(`Invited ${longEmail}`),
		Badge(h, { tone: "danger", emphasis: "solid" }).children("Overdue since January 1, 1999"),
		Badge(h, { tone: "success", emphasis: "solid" }).children("Paid $1,284,000,000.00"),
		Badge(h, { tone: "accent", pill: true }).children("🚀 Beta"),
		Badge(h).children("测试版"),
		Badge(h, { tone: "neutral", dot: true }).children("قيد المراجعة"),
		h.ul.attrs(sx(styles.list)).children(counts.map(({ name, count }) =>
			h.li.key(name).attrs(sx(styles.item)).children(
				name,
				Badge(h, { tone: count === 0 ? "neutral" : "danger", emphasis: count === 0 ? "soft" : "solid", pill: true, size: "sm" })
					.attr("aria-label", `${count.toLocaleString("en-US")} ${name.toLowerCase()}`)
					.children(count > 99 ? "99+" : String(count)),
			))),
	)

export const example = { title: "Worst case" }
