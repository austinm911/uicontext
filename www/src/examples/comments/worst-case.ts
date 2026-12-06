import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type CommentThread, Comments } from "../../../../src/Comments.ts"
import { sx } from "../../../../src/Sx.ts"
import { worstComments } from "../_shared/worst-comments.ts"
import { aleksandra, bot, christopher, germanLabel, longEmail, longTitle, ngocHan, worstActors, worstNow, xiuying } from "../_shared/worst-data.ts"

// A thread quoting a whole sentence, a bare link and a German compound, 1,284 reactions, one-letter
// and emoji names, Arabic and Chinese, an agent writing for someone, a reply from years ago, a
// resolved thread and a long run of replies that folds.

const styles = stylex.create({ frame: { inlineSize: "min(100%, 36rem)" } })

const threads: ReadonlyArray<CommentThread> = [
	{ id: "quoted", quote: longTitle, comments: [
		{ id: "q1", actor: bot, body: `I found 1,284 invoices like this. Write to ${longEmail} for the full list.`, at: "2026-12-01T11:58:00Z", reactions: [{ emoji: "🧾", count: 1284, mine: true, names: [aleksandra.name, christopher.name] }, { emoji: "🦊", count: 1, mine: false }] },
		{ id: "q2", actor: ngocHan, body: "يجب أن يظهر اسم الشركة كاملاً في الفاتورة.", at: "2026-12-01T11:59:30Z" },
		{ id: "q3", actor: xiuying, body: "我来看看发票模板。", at: "2026-12-01T11:59:50Z", mine: false },
		{ id: "q4", actor: aleksandra, body: germanLabel, at: "2026-12-01T12:00:00Z", mine: true, edited: true },
	] },
	...worstComments,
	{ id: "resolved", resolved: true, comments: [{ id: "r1", actor: christopher, body: "Fixed in the March template.", at: "2019-03-04T08:00:00Z" }] },
	{ id: "long", comments: Array.from({ length: 24 }, (_, i) => ({
		id: `l${i}`,
		actor: worstActors[i % worstActors.length]!,
		body: i % 3 === 0 ? "+1" : `Reply ${i + 1}`,
		at: new Date(Date.parse("2026-11-30T09:00:00Z") + i * 45 * 60 * 1000).toISOString(),
	})) },
]

export const CommentsWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		Comments(h, {
			props: { label: "Comments on ENG-10482", agentId: "comments-worst", threads, me: aleksandra, mentionables: worstActors, now: worstNow },
		}),
	)

export const example = { title: "Worst case" }
