import type { Html } from "effect/ui/html"
import { StatusTimeline } from "../../../../src/StatusTimeline.ts"

export const Refund = <M>(h: Html.H<M>) =>
	StatusTimeline(h, {
		label: "Refund",
		steps: [{ title: "Requested", state: "done", time: "2 Dec" }, { title: "Approved", state: "current", time: "Today" }, { title: "Paid back", state: "upcoming" }],
	})
