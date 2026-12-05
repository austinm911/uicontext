import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ConversationView } from "../../../../src/kit/Conversation.ts"
import { sx } from "../../../../src/Sx.ts"
import { worstMessages } from "../_shared/worst-messages.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 40rem)" } })

// a URL and an email with nowhere to break, a 48 MB file with a long name, a one-letter name, Chinese
export const ConversationWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		ConversationView(h, { props: { label: "Discussion", messages: worstMessages, me: "aleksandra" }, onEmit: { RequestedAction: () => undefined } }),
	)

export const example = { title: "Worst case" }
