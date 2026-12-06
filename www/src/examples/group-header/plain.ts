import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { GroupHeader } from "../../../../src/GroupHeader.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { inlineSize: "min(100%, 26rem)" },
	rows: { margin: 0, marginBlockEnd: space.md, padding: 0, listStyle: "none" },
	row: { paddingBlock: space.sm, paddingInline: space.sm, fontSize: font.sm, borderBlockEndWidth: stroke.hairline, borderBlockEndStyle: "solid", borderBlockEndColor: color.line },
})

const lanes = [
	{ title: "Needs your review", tone: "accent" as const, rows: ["Dark mode for settings", "Retry failed webhooks"] },
	{ title: "Waiting on others", rows: ["Rate-limit the export API", "New invoice template", "Search by customer email"] },
]

// pull requests grouped by what they wait on: headings without a toggle, one in the accent
export const ReviewLanes = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		lanes.map((lane) =>
			h.section.key(lane.title).children(
				GroupHeader(h, { title: lane.title, count: lane.rows.length, ...(lane.tone === undefined ? {} : { tone: lane.tone }), headingLevel: 2 }),
				h.ul.attrs(sx(styles.rows)).children(lane.rows.map((r) => h.li.key(r).attrs(sx(styles.row)).children(r))),
			)),
	)

export const example = { title: "Plain headings", description: "Without `onToggle` it's a heading and a count; `headingLevel` places it among the page's headings.", order: 1 }
