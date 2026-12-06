import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { Attribution } from "../../../../src/Attribution.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { aleksandra, bot, christopher, fox, germanLabel, j, ngocHan, xiuying } from "../_shared/worst-data.ts"

// In a narrow panel: every part at once with the longest names, a one-letter name with no time, an
// Arabic name in an Arabic locale, Chinese and emoji names, a routine with a long tool name and a
// date years ahead, and the compact mark.

const styles = stylex.create({
	panel: {
		display: "grid",
		gap: space.md,
		inlineSize: 260,
		maxInlineSize: "100%",
		padding: space.md,
		borderRadius: corner.control,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
	},
})

const arabic: Actor = { id: "layla", name: "ليلى عبد الرحمن الهاشمي", kind: "person" }
const routine: Actor = { id: "nightly", name: "Nightly reconciliation of every open invoice", kind: "routine" }

export const AttributionWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.panel)).children(
		Attribution(h, { action: "Sent", actor: bot, onBehalfOf: aleksandra, approvedBy: christopher, via: germanLabel, at: "2026-12-01T11:59:00Z", href: "#run-10482", hrefLabel: "View run", timeZone: "UTC" }),
		Attribution(h, { actor: j }),
		Attribution(h, { action: "عدّل", actor: arabic, at: "2026-12-01T08:45:00Z", locale: "ar-EG", timeZone: "UTC", words: { by: "بواسطة", onBehalfOf: "نيابة عن", via: "عبر", approvedBy: "بموافقة" } }),
		Attribution(h, { action: "Edited", actor: xiuying, onBehalfOf: fox, at: "2026-12-01T12:00:00Z", timeZone: "UTC" }),
		Attribution(h, { action: "Scheduled", actor: routine, via: "the Northwind Industries Holdings billing connector", at: "2031-02-28T23:59:00Z", timeZone: "UTC" }),
		Attribution(h, { action: "Drafted", actor: bot, onBehalfOf: ngocHan, at: "2026-12-01T11:00:00Z", timeZone: "UTC", iconOnly: true }),
	)

export const example = { title: "Worst case" }
