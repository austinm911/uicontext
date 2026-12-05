import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ActivityInbox } from "../../../../src/kit/ActivityInbox.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner } from "../../../../src/tokens.stylex.ts"
import { now } from "../_shared/chat.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 44rem)", overflow: "hidden", borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel },
})

// Nothing yet: the empty state says what will land here
export const CaughtUp = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(ActivityInbox(h, {
		props: { agentId: "activity-caught-up", items: [], filter: "all", now },
		onEmit: { RequestedFilter: () => undefined, RequestedMarkRead: () => undefined, RequestedMarkAllRead: () => undefined },
	}))

export const example = { title: "Nothing yet" }
