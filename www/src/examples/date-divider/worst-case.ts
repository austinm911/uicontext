import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { DateDivider, dayLabel } from "../../../../src/DateDivider.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { worstNow } from "../_shared/worst-data.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xs, inlineSize: "min(100%, 20rem)" } })

const timeZone = "Pacific/Kiritimati"

// days told against a fixed now, in a time zone 14 hours ahead: tomorrow, decades back and ahead, German, Arabic, Japanese, and free words
const days = [
	{ key: "tomorrow", label: dayLabel("2026-12-02T09:00:00Z", { now: worstNow, timeZone, locale: "en-GB" }) },
	{ key: "past", label: dayLabel("1999-12-31T23:59:00Z", { now: worstNow, timeZone, locale: "en-GB" }) },
	{ key: "future", label: dayLabel("2099-09-14T12:00:00Z", { now: worstNow, timeZone, locale: "en-GB" }) },
	{ key: "de", label: dayLabel("2026-11-27T12:00:00Z", { now: worstNow, timeZone, locale: "de-DE" }) },
	{ key: "de-date", label: dayLabel("2025-09-30T12:00:00Z", { now: worstNow, timeZone, locale: "de-DE" }) },
	{ key: "ar", label: dayLabel("2025-02-14T12:00:00Z", { now: worstNow, timeZone, locale: "ar-EG" }) },
	{ key: "ja", label: dayLabel("2025-02-14T12:00:00Z", { now: worstNow, timeZone, locale: "ja-JP" }) },
	{ key: "words", label: "Before you joined Northwind Industries Holdings (1,284 earlier messages)" },
]

export const DateDividerWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		days.map((d, i) => h.div.key(d.key).children(DateDivider(h, { label: d.label, align: i % 2 === 0 ? "center" : "start" }))),
	)

export const example = { title: "Worst case" }
