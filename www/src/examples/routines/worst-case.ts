import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { RoutineCard, RoutineList } from "../../../../src/Routine.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longTitle, longUrl } from "../_shared/worst-data.ts"

export const example = {
	title: "Worst case",
	description: "A long title and schedule, an unbroken webhook address, Japanese and Arabic, a run in 2099, a long pause reason, 30 recent results, a refused request; then no routines at all.",
}

const results = Array.from({ length: 30 }, (_, i) => ({
	id: `r${i}`,
	at: `2026-11-${String(30 - i).padStart(2, "0")}T09:00:00Z`,
	status: i % 4 === 1 ? ("failed" as const) : ("succeeded" as const),
	...(i % 4 === 1 ? { reason: `${longTitle}, and the chat account’s sign-in expired` } : {}),
}))

const styles = stylex.create({ frame: { display: "grid", gap: space.xl, inlineSize: "min(100%, 36rem)" } })

export const RoutinesWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		RoutineList(h, {
			status: "ready",
			empty: { title: "No routines yet" },
			children: [
				RoutineCard(h, {
					key: "long",
					props: {
						id: "long", agentId: "routine-worst-long", title: longTitle,
						trigger: { kind: "schedule", text: "Every second Tuesday of the month at 9:30am, except on public holidays in Germany, Japan and Saudi Arabia", parsed: "30 9 8-14 * 2" },
						state: "paused", pausedReason: `Paused after 1,284 failures in a row. ${longTitle}.`,
						nextRun: null, timeZone: "Pacific/Kiritimati", showYear: true, lastResults: results,
						can: ["pause", "resume", "test", "reschedule", "delete"],
						outcome: { _tag: "Refused", request: "resume", reason: "Only Aleksandra Wiśniewska-Kowalczyk can resume this routine." },
					},
				}),
				RoutineCard(h, {
					key: "webhook",
					props: {
						id: "webhook", agentId: "routine-worst-webhook", title: "週次ダイジェストを投稿する",
						trigger: { kind: "webhook", text: "When the warehouse posts to the address below" },
						state: "active", nextRun: "2099-12-31T23:59:00Z", timeZone: "Asia/Tokyo", showYear: true,
						webhook: { url: `${longUrl}&hook=9f8e7d6c5b4a39281706f5e4d3c2b1a09f8e7d6c5b4a39281706f5e4d3c2b1a0` },
						can: ["pause", "test", "delete"], labels: { test: "Run now", delete: "End routine" },
					},
				}),
				RoutineCard(h, {
					key: "ar",
					props: {
						id: "ar", agentId: "routine-worst-ar", title: "إرسال تقرير المبيعات",
						trigger: { kind: "event", text: "عندما تصل فاتورة جديدة" },
						state: "proposed", timeZone: "Asia/Riyadh", can: ["approve", "decline"],
					},
				}),
				RoutineCard(h, {
					key: "j",
					props: { id: "j", agentId: "routine-worst-j", title: "J", trigger: { kind: "manual", text: "Run by hand" }, state: "ended", timeZone: "UTC", can: [], readOnly: "Only the owner changes this routine" },
				}),
			],
		}),
		RoutineList(h, { status: "ready", empty: { title: "No routines yet", hint: "Ask the agent to do something on a schedule." }, children: [] }),
	)
