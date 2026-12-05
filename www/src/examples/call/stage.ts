import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Call } from "../../../../src/kit/Call.ts"
import { sx } from "../../../../src/Sx.ts"
import { corner } from "../../../../src/tokens.stylex.ts"
import { callers } from "../_shared/chat-call.ts"
import { now } from "../_shared/chat.ts"

const styles = stylex.create({
	frame: { blockSize: 440, inlineSize: "min(100%, 52rem)", overflow: "hidden", borderRadius: corner.card },
})

// Full size: Mira shares her screen, so it leads, wide; a ring shows who's speaking
export const CallStage = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(Call(h, {
		props: {
			agentId: "call-stage",
			layout: "stage",
			title: "#design-crit",
			participants: callers.map((p) => (p.id === "mira" ? { ...p, sharing: true } : p)),
			muted: true,
			video: false,
			sharing: false,
			startedAt: "2026-12-01T13:52:00Z",
			now,
		},
		onEmit: { RequestedMute: () => undefined, RequestedVideo: () => undefined, RequestedShare: () => undefined, RequestedLeave: () => undefined, RequestedLayout: () => undefined },
	}))

export const example = { title: "Stage", stage: "fill", uses: "domain" }
