import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ChannelHeader } from "../../../../src/kit/ChannelHeader.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner } from "../../../../src/tokens.stylex.ts"
import { ben, maya } from "../_shared/chat.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 26rem)", overflow: "hidden", borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card },
})

// A DM on a phone: their face, presence and status, a Back link, and Call; the topic and faces give way
export const DirectMessageHeader = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(ChannelHeader(h, {
		props: {
			name: "Ben Okafor",
			kind: "dm",
			id: "ben",
			presence: "active",
			status: "📍",
			members: { total: 2, faces: [ben, maya] },
			call: null,
			notify: "all",
			muted: false,
			tab: "messages",
			back: "#dms",
		},
		onEmit: {
			RequestedTab: () => undefined,
			RequestedNotify: () => undefined,
			RequestedMute: () => undefined,
			RequestedCall: () => undefined,
			RequestedMembers: () => undefined,
			RequestedCopyLink: () => undefined, RequestedSummary: () => undefined,
		},
	}))

export const example = { title: "Direct message" }
