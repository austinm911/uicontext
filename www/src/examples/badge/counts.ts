import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Badge } from "../../../../src/Badge.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	list: { display: "grid", gap: space.xs, inlineSize: "min(100%, 16rem)", margin: 0, padding: 0, listStyle: "none" },
	item: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.md, fontSize: font.base, color: color.fg },
})

const inboxes = [
	{ name: "Inbox", count: 3, tone: "accent" as const },
	{ name: "Assigned to me", count: 12, tone: "neutral" as const },
	{ name: "Failed runs", count: 128, tone: "danger" as const },
]

export const Counts = <M>(h: Html.H<M>) =>
	h.ul.attrs(sx(styles.list)).children(
		inboxes.map((inbox) =>
			h.li.key(inbox.name).attrs(sx(styles.item)).children(
				inbox.name,
				// a count over 99 reads as 99+, so the column keeps its width
				Badge(h, { tone: inbox.tone, emphasis: inbox.tone === "neutral" ? "soft" : "solid", pill: true, size: "sm" })
					.attr("aria-label", `${inbox.count} unread`)
					.children(inbox.count > 99 ? "99+" : String(inbox.count)),
			)),
	)

export const example = { title: "Counts", description: "`pill` and `solid` for counts. Give a bare number an `aria-label` that says what it counts.", order: 1 }
