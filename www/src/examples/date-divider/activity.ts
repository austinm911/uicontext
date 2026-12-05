import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { DateDivider, groupByDay } from "../../../../src/DateDivider.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { inlineSize: "min(100%, 28rem)" },
	list: { display: "grid", gap: space.xs, margin: 0, padding: 0, listStyle: "none", paddingBlockEnd: space.sm },
	row: { display: "flex", justifyContent: "space-between", gap: space.md, fontSize: font.sm },
	time: { flexShrink: 0, fontSize: font.xs, color: color.muted, fontVariantNumeric: "tabular-nums" },
})

const now = "2026-12-04T16:30:00Z"
const timeZone = "America/New_York"
const clock = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" })

// what happened to an issue, newest first, in New York time: 01:00 UTC on the 4th is still the 3rd there
const events = [
	{ id: "e1", at: "2026-12-04T15:10:00Z", text: "Ada Okafor closed the issue" },
	{ id: "e2", at: "2026-12-04T01:00:00Z", text: "Deploy 3f9a2c reached production" },
	{ id: "e3", at: "2026-12-03T14:30:00Z", text: "Tomás García linked a pull request" },
	{ id: "e4", at: "2026-11-30T16:00:00Z", text: "Priya Raman set priority to High" },
	{ id: "e5", at: "2026-11-18T13:20:00Z", text: "Wei Chen opened the issue" },
]

export const IssueActivity = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		groupByDay(events, (e) => e.at, { now, timeZone, locale: "en-US" }).map((day) =>
			h.section.key(day.key).children(
				DateDivider(h, { label: day.label, align: "start" }),
				h.ul.attrs(sx(styles.list)).children(
					day.items.map((e) => h.li.key(e.id).attrs(sx(styles.row)).children(h.span.children(e.text), h.span.attrs(sx(styles.time)).children(clock.format(new Date(e.at)))))),
			)),
	)

export const example = { title: "Activity, in the reader's time zone", description: "`align: \"start\"` puts the day at the line's start. `timeZone` decides which day an instant falls on.", order: 1 }
