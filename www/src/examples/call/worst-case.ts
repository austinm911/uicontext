import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Call, type CallParticipant } from "../../../../src/Call.ts"
import { sx } from "../../../../src/Sx.ts"
import { corner, space } from "../../../../src/tokens.stylex.ts"
import { bot, worstActors, worstNow } from "../_shared/worst-data.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.xl },
	bar: { inlineSize: "min(100%, 17rem)" },
	stage: { blockSize: 440, inlineSize: "min(100%, 52rem)", overflow: "hidden", borderRadius: corner.card },
})

// the hard names, two speaking at once, one sharing; then 40 more, so the tiles run past the stage
const hard: ReadonlyArray<CallParticipant> = [
	...worstActors.map((a, i): CallParticipant => ({ id: a.id, name: a.name, muted: i % 3 === 0, speaking: i === 1 || i === 4, sharing: i === 2, agent: a.kind === "agent" })),
	{ id: "mohammed", name: "محمد عبد الرحمن", video: true, speaking: true },
]
const crowd = Array.from({ length: 40 }, (_, i): CallParticipant => ({ id: `guest-${i}`, name: `Guest ${i + 1}`, muted: true }))

// alone in a call with a 60-character name that has run for 26 hours; then a stage of 50 with long,
// one-letter, Chinese and Arabic names, three speaking and a screen shared
export const CallWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		h.div.key("alone").attrs(sx(styles.bar)).children(Call(h, {
			key: "alone",
			props: {
				agentId: "call:worst-alone",
				layout: "bar",
				title: "#customer-escalations-northwind-industries-holdings-emea-2026",
				noun: "huddle",
				participants: [{ id: bot.id, name: bot.name, agent: true, muted: true }],
				muted: true,
				video: false,
				sharing: false,
				startedAt: "2026-11-30T10:00:00Z",
				now: worstNow,
			},
		})),
		h.div.key("crowd").attrs(sx(styles.stage)).children(Call(h, {
			key: "crowd",
			props: {
				agentId: "call:worst-crowd",
				layout: "stage",
				title: "Northwind Industries Holdings all-hands",
				participants: [...hard, ...crowd],
				muted: false,
				video: true,
				sharing: false,
				startedAt: "2026-12-01T11:59:59Z",
				now: worstNow,
			},
		})),
	)

export const example = { title: "Worst case" }
