import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { StatusTimeline } from "../../../../src/StatusTimeline.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 26rem)" } })

// an order's tracking page: what happened, what's happening, what's next
export const OrderTracking = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		StatusTimeline(h, {
			label: "Order 4417",
			steps: [
				{ title: "Ordered", state: "done", time: "Mon 2 Dec, 09:14", datetime: "2026-12-02T09:14:00Z" },
				{ title: "Packed", state: "done", time: "Mon 2 Dec, 16:40", datetime: "2026-12-02T16:40:00Z", description: "2 parcels from the Leeds warehouse" },
				{ title: "Shipped", state: "done", time: "Tue 3 Dec, 07:05", datetime: "2026-12-03T07:05:00Z" },
				{ title: "Out for delivery", state: "current", time: "Today, 08:22", description: "Arriving between 13:00 and 15:00. Your driver is Sam." },
				{ title: "Delivered", state: "upcoming" },
			],
		}),
	)

export const example = { title: "Order tracking" }
