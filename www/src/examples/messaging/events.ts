import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ThreadEvent } from "../../../../src/kit/Messaging.ts"
import { sx } from "../../../../src/Sx.ts"

export const example = {
	title: "Inline events",
	description: "Things that happened, not things said: a routine made, another agent asked, work handed on, something learned. The subject links to it.",
	order: 2,
}

const styles = stylex.create({ column: { display: "flex", flexDirection: "column", width: "min(100%, 30rem)" } })

export const Events = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.column)).children(
		ThreadEvent(h, { text: "Created routine", subject: "Morning briefing", icon: "routine", href: "#briefing" }),
		ThreadEvent(h, { text: "Asked", subject: "Inbox", icon: "handoff", href: "#inbox" }),
		ThreadEvent(h, { text: "Message from", subject: "Chief of Staff", icon: "message", href: "#chief" }),
		ThreadEvent(h, { text: "Remembered", subject: "Meetings only after 10:00 AM", icon: "memory" }),
		ThreadEvent(h, { text: "Paused routine", subject: "Weekly team update", icon: "pause" }),
	)
