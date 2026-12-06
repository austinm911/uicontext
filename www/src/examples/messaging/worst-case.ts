import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Bubble, BubbleGroup, ThreadEvent, TimeDivider } from "../../../../src/Messaging.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { bot, germanLabel, longEmail, longTitle, longUrl } from "../_shared/worst-case.ts"

const styles = stylex.create({
	thread: { display: "flex", flexDirection: "column", gap: space.lg, inlineSize: "min(100%, 34rem)" },
})

// a link and an email with nowhere to break, a long agent name mentioned, a one-letter bubble,
// a lone emoji, Arabic and Chinese, a run of short bubbles, and a date years away
export const MessagingWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.thread)).children(
		TimeDivider(h, "Wednesday, 31 December 2031, 11:59 PM", "2031-12-31T23:59:00Z"),
		BubbleGroup(h, {
			mine: true,
			children: [
				Bubble(h, { mine: true, text: `Can you check ${longUrl} and tell ${longEmail}?` }),
				Bubble(h, { mine: true, text: `@${bot.name} ${germanLabel}`, mentions: [bot.name] }),
				Bubble(h, { mine: true, text: "k" }),
				Bubble(h, { mine: true, text: "🦊" }),
			],
		}),
		ThreadEvent(h, { text: "Handed to", subject: bot.name, icon: "handoff", href: "#relay" }),
		BubbleGroup(h, {
			children: [
				Bubble(h, { text: `${longTitle}.\n\nI found 1,284 invoices like it.\nThe oldest is from 3 March 2019.` }),
				Bubble(h, { text: "تم إرسال الفاتورة رقم ١٢٨٤ إلى العميل." }),
				Bubble(h, { text: "我来看看发票模板。" }),
				...Array.from({ length: 12 }, (_, i) => Bubble(h, { text: `Invoice ${10_000 + i} checked.` })),
			],
		}),
		ThreadEvent(h, { text: "Created routine", subject: "Every weekday at 6:00 AM, reconcile every European Union invoice against the ledger", icon: "routine" }),
	)

export const example = { title: "Worst case" }
