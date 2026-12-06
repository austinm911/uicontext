import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { StatusTimeline } from "../../../../src/StatusTimeline.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longTitle, longUrl } from "../_shared/worst-case.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xxl, inlineSize: "min(100%, 22rem)" } })

// a long title and a URL with nowhere to break, a German compound, Arabic, a far-off date with its
// zone, a step that took 1,284 hours, steps with no time at all; then a timeline of one step
export const StatusTimelineWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		StatusTimeline(h, {
			label: `Order NW-2026-000001284 for ${germanLabel}`,
			steps: [
				{ title: longTitle, state: "done", time: "Wednesday 31 December 2031, 23:59 GMT+14:00", datetime: "2031-12-31T09:59:00Z", meta: "1,284h 59m 59s" },
				{ title: germanLabel, state: "done", time: "1 Jan 2024", datetime: "2024-01-01T00:00:00Z", description: longUrl },
				{ title: "x", state: "failed" },
				{ title: "تم الشحن من المستودع", state: "done", time: "الثلاثاء ٣ ديسمبر، ٠٧:٠٥", description: "طردان من مستودع الرياض" },
				{ title: "配達中 🚚", state: "current", time: "Today, 08:22" },
				{ title: "Delivered", state: "upcoming" },
			],
		}),
		StatusTimeline(h, { label: "Order 1", working: false, steps: [{ title: "Waiting for the customer’s legal team to approve the purchase order", state: "current" }] }),
	)

export const example = { title: "Worst case" }
