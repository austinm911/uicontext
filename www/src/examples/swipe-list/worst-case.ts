import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { SwipeItem, SwipeList } from "../../../../src/SwipeList.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail, longTitle, longUrl } from "../_shared/worst-data.ts"

// A phone's width: a long title and description, a link and an email with nowhere to break, "x"
// with nothing else, emoji, Chinese and Arabic, a long time stamp, long action names; and a list
// with nothing left in it.

const styles = stylex.create({
	wrap: { display: "grid", gap: space.lg, inlineSize: "min(100%, 20rem)" },
})

const items: ReadonlyArray<SwipeItem> = [
	{ id: "w1", title: longTitle, description: `Christopher Alexander Montgomery III commented: ${longTitle}`, meta: "Yesterday", unread: true },
	{ id: "w2", title: longUrl, description: longEmail, meta: "3 years ago" },
	{ id: "w3", title: "x" },
	{ id: "w4", title: "🎉🎉🎉", description: "🦊 Fox reacted", meta: "1,284 d", unread: true },
	{ id: "w5", title: "王秀英提到了你", description: "顧客の請求書でPDFの会社名が切れる問題", meta: "9:41" },
	{ id: "w6", title: "تم تعيين مهمة جديدة لك", description: "محمد عبد الرحمن الهاشمي", meta: "٢ د", unread: true },
	{ id: "w7", title: germanLabel, meta: "2m" },
]

const Message = UiSchema.TaggedEnum({ Acted: { id: Schema.String, action: Schema.String } })

export const SwipeListWorstCase = Html.component({
	name: "SwipeListWorstCase",
	model: Schema.Struct({ items: Schema.Array(SwipeItem) }),
	message: Message,
}).make({
	init: () => ({ items }),
	update: {
		Acted: ($, { id, action }) =>
			action === "archive"
				? $.evolve({ items: (all) => all.filter((i) => i.id !== id) })
				: $.evolve({ items: (all) => all.map((i) => (i.id === id ? { ...i, unread: !(i.unread ?? false) } : i)) }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			SwipeList(h, {
				key: "worst",
				props: {
					label: "Notifications",
					items: model.items,
					left: { id: "archive", label: "Archive and stop notifying me", tone: "danger", removes: true },
					right: { id: "read", label: "Als gelesen markieren", tone: "info" },
				},
				onEmit: { Acted: ({ id, action }) => Message.Acted({ id, action }) },
			}),
			SwipeList(h, {
				key: "empty",
				props: { label: "Archived", items: [], empty: "Nothing archived yet. Swipe a notification left to archive it." },
				onEmit: { Acted: () => Message.Acted({ id: "", action: "" }) },
			}),
		),
})

export const example = { title: "Worst case" }
