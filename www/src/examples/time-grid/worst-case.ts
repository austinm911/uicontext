import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { expandEvents } from "../../../../src/schedule/Events.ts"
import { TimeGrid } from "../../../../src/schedule/TimeGrid.ts"
import { sx } from "../../../../src/Sx.ts"
import { now, today, zone } from "../_shared/schedule.ts"
import { worstEvents } from "./worst-events.ts"

// a long title in fifteen minutes, no title, five minutes, six calls at once, eight all-day events
// on one day, a trip from November to January, a deploy over two midnights, and a second zone
// nineteen hours ahead
const styles = stylex.create({ frame: { display: "flex", flexDirection: "column", blockSize: 640, inlineSize: "100%" } })

export const TimeGridWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		TimeGrid(h, {
			props: {
				label: "Team calendar",
				occurrences: expandEvents(worstEvents, "2026-11-01T00:00:00Z", "2027-01-31T00:00:00Z"),
				date: today,
				view: "week",
				timeZone: zone,
				secondZone: "Pacific/Kiritimati",
				now,
				weekStart: 1,
				scrollTo: 8 * 60 + 30,
				locale: "en-US",
			},
		}),
	)

export const example = { title: "Worst case", stage: "fill" }
