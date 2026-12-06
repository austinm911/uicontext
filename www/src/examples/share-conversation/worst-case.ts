import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { ShareConversation, type SharedLink } from "../../../../src/chat/ShareConversation.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longTitle, worstNow } from "../_shared/worst-data.ts"

const styles = stylex.create({ row: { display: "flex", flexWrap: "wrap", gap: space.sm } })

const cases: ReadonlyArray<{ readonly id: string; readonly label: string; readonly title: string; readonly messages: number; readonly link: SharedLink | null }> = [
	{
		id: "stale",
		label: "Shared years ago",
		title: longTitle,
		messages: 1_291,
		link: { url: "https://chat.example.com/share/9f8e7d6c-5b4a-4c3d-8e2f-1a0b9c8d7e6f-invoice-pdf-cuts-off-long-company-names", createdAt: "2023-02-14T09:00:00Z", messages: 7, showName: true },
	},
	{
		id: "one",
		label: "One message since",
		title: "x",
		messages: 2,
		link: { url: "https://chat.example.com/share/x", createdAt: "2026-12-01T11:59:58Z", messages: 1, showName: false },
	},
	{ id: "ar", label: "Arabic, no messages", title: "خطة إطلاق المنتج في ستة أسابيع للسوق الخليجي", messages: 0, link: null },
	{ id: "zh", label: "Chinese, saving", title: "第三季度财务报告摘要与下一步行动计划🎉", messages: 10_000, link: null },
]

const Message = UiSchema.TaggedEnum({ Opened: { id: Schema.String }, Closed: {} })

// a 120-character title shared three years and 1,284 messages ago behind a long URL, a one-letter
// title with one message since, an Arabic chat with none, and 10,000 messages while it saves
export const ShareConversationWorstCase = Html.component({
	name: "ShareConversationWorstCase",
	model: Schema.Struct({ open: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ open: null }),
	update: {
		Opened: ($, { id }) => $.evolve({ open: id }),
		Closed: ($) => $.evolve({ open: null }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.row)).children(
			...cases.map((c) =>
				h.span.key(c.id).children(
					Button(h, {}).on("click", Message.Opened({ id: c.id })).children(c.label),
					ShareConversation(h, {
						key: c.id,
						props: { open: model.open === c.id, title: c.title, messages: c.messages, link: c.link, now: worstNow, busy: c.id === "zh" },
						onEmit: {
							RequestedClose: () => Message.Closed(),
							RequestedLink: () => Message.Closed(),
							RequestedUpdate: () => Message.Closed(),
							RequestedDelete: () => Message.Closed(),
						},
					}),
				)),
		),
})

export const example = { title: "Worst case" }
