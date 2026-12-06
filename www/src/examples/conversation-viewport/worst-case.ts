import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ConversationViewport } from "../../../../src/ConversationViewport.ts"
import { Conversation, type ConversationMessage } from "../../../../src/Conversation.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { aleksandra, bot, j } from "../_shared/worst-data.ts"
import { worstMessages } from "../_shared/worst-messages.ts"

const styles = stylex.create({
	rows: { display: "grid", gap: space.xl, inlineSize: "min(100%, 38rem)" },
	row: { display: "grid", gap: space.sm },
	label: { color: color.muted, fontSize: font.sm },
})

// 1,280 short exchanges a minute apart, then the worst names, links and files at the bottom
const history: ReadonlyArray<ConversationMessage> = Array.from({ length: 1280 }, (_, i) => {
	const minute = i % (24 * 60)
	return {
		id: `h${i}`,
		actor: i % 2 === 0 ? aleksandra : bot,
		at: `2026-11-30T${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}:00Z`,
		body: i % 2 === 0 ? `Check invoice ${10_000 + i}.` : `Invoice ${10_000 + i} is fine.`,
	}
})

// one message: a token with nowhere to break, then a right-to-left line
const single: ReadonlyArray<ConversationMessage> = [
	{
		id: "one",
		actor: j,
		at: "2026-12-01T09:00:00Z",
		body: "acme_live_51NvX9qKZ8yP3mT7wR2bH6cJ4dF1gL0aS5eU9iO8pA3zX7vC2nB6mQ4wE1rT0yU\n\nتم إرسال الفاتورة إلى العميل.",
	},
]

const cases = [
	{ key: "many", label: "1,284 messages", messages: [...history, ...worstMessages] },
	{ key: "one", label: "One message", messages: single },
	{ key: "none", label: "No messages yet", messages: [] },
]

export const ConversationViewportWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.rows)).children(
		cases.map(({ key, label, messages }) =>
			h.div.key(key).attrs(sx(styles.row)).children(
				h.span.attrs(sx(styles.label)).children(label),
				ConversationViewport(h, {
					key,
					props: { label, maxHeight: key === "many" ? 360 : 200 },
					slots: { content: Conversation(h, { messages, me: aleksandra.id, timeZone: "UTC", label: `${label}: messages` }) },
				}),
			)),
	)

export const example = { title: "Worst case" }
