import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ChannelSidebar } from "../../../../src/kit/ChannelSidebar.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { sections } from "../_shared/chat-sidebar.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 17rem)", padding: space.sm, borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.raised },
})

// Only what's unread, in every section; a muted channel stays out unless it mentions you
export const UnreadsOnly = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(ChannelSidebar(h, {
		props: { label: "Unread conversations", sections, current: "general", unreadsOnly: true },
		onEmit: { RequestedToggleSection: () => undefined, RequestedUnreadsOnly: () => undefined, RequestedMove: () => undefined, RequestedOpen: () => undefined },
	}))

export const example = { title: "Unreads only", uses: "domain" }
