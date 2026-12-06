import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ConversationList } from "../../../../src/chat/ConversationList.ts"
import type { ConversationSummary } from "../../../../src/domain/Chat.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { longTitle, longUrl, worstNow } from "../_shared/worst-case.ts"

const styles = stylex.create({
	frame: { display: "flex", flexDirection: "column", inlineSize: "min(100%, 17rem)", blockSize: "34rem", padding: space.md, borderRadius: corner.card, backgroundColor: color.raised, boxShadow: `inset 0 0 0 1px ${color.line}` },
})

const projects = [
	{ id: "board", name: "Northwind Industries Holdings — Board Reporting and Investor Relations 2026" },
	{ id: "ar", name: "إطلاق المنتج في الشرق الأوسط" },
	{ id: "q", name: "Q" },
]

const chat = (id: string, title: string, updatedAt: string, extra: Partial<ConversationSummary> = {}): ConversationSummary =>
	({ id, title, updatedAt, ...extra })

const day = 86_400_000
// 400 more, one every three days back to 2023, so the list runs into months and years
const older = Array.from({ length: 400 }, (_, i) =>
	chat(`old-${i}`, `Weekly metrics review ${400 - i}`, new Date(Date.parse("2026-11-20T09:00:00Z") - i * 3 * day).toISOString()))

const conversations: ReadonlyArray<ConversationSummary> = [
	chat("long", longTitle, "2026-12-01T11:58:00Z", { pinned: true, shared: true }),
	chat("url", longUrl, "2026-12-01T09:00:00Z"),
	chat("untitled", "Untitled chat", "2026-12-01T08:00:00Z"),
	chat("x", "x", "2026-11-30T18:00:00Z"),
	chat("emoji", "🚀🚀🚀 Launch checklist 🎉", "2026-11-29T10:00:00Z", { project: "ar" }),
	chat("zh", "第三季度财务报告摘要与下一步行动计划", "2026-11-26T10:00:00Z"),
	chat("ar", "مراجعة عقد التوزيع مع شركة نورثويند", "2026-11-25T10:00:00Z", { project: "ar" }),
	chat("board", "Draft the letter to shareholders", "2026-11-12T10:00:00Z", { project: "board", pinned: true }),
	...older,
]

// a pinned title of 120 characters, a URL with nowhere to break, Chinese and Arabic, a one-letter
// title, a 75-character project and one with no chats, and 408 chats back to 2023
export const ConversationListWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		ConversationList(h, {
			props: { conversations, projects, now: worstNow, current: "long", href: "#:id", timeZone: "UTC" },
		}),
	)

export const example = { title: "Worst case" }
