import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Inbox } from "../../../../src/kit/Inbox.ts"
import { sx } from "../../../../src/Sx.ts"
import { worstInbox } from "../_shared/worst-case.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 40rem)" } })

// a long title and an email with nowhere to break, "x" with no summary or sender, Chinese
export const InboxWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		Inbox(h, {
			props: { label: "Inbox", items: worstInbox },
			onEmit: {
				RequestedOpen: () => undefined,
				RequestedDone: () => undefined,
				RequestedRead: () => undefined,
				RequestedSnooze: () => undefined,
				RequestedAction: () => undefined,
				RequestedUndo: () => undefined,
			},
		}),
	)

export const example = { title: "Worst case" }
