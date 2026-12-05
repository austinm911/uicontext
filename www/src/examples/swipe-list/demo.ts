import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { SwipeItem, SwipeList } from "../../../../src/SwipeList.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { display: "grid", gap: space.sm, inlineSize: "min(100%, 26rem)" },
	note: { margin: 0, fontSize: font.sm, color: color.muted },
})

const Message = UiSchema.TaggedEnum({ Acted: { id: Schema.String, action: Schema.String } })

const start: ReadonlyArray<SwipeItem> = [
	{ id: "1", title: "Priya Raman", description: "Pricing page copy is ready for review", meta: "9:41", unread: true },
	{ id: "2", title: "Billing", description: "Your November invoice is $1,240.00", meta: "8:02", unread: true },
	{ id: "3", title: "Kenji Watanabe", description: "Re: offline mode, sync conflicts", meta: "Yesterday" },
	{ id: "4", title: "Status", description: "Resolved: elevated API errors in eu-west-1", meta: "Mon" },
	{ id: "5", title: "Ada Okafor", description: "Q1 planning doc, comments welcome", meta: "Sun" },
]

// a phone inbox: swipe left to archive, right to mark read or unread
export const Inbox = Html.component({
	name: "Inbox",
	model: Schema.Struct({ items: Schema.Array(SwipeItem), last: Schema.String }),
	message: Message,
}).make({
	init: () => ({ items: start, last: "" }),
	update: {
		Acted: ($, { id, action }) => {
			const title = $.model.items.find((i) => i.id === id)?.title ?? ""
			return action === "archive"
				? $.evolve({ items: (items) => items.filter((i) => i.id !== id), last: `Archived ${title}.` })
				: $.evolve({ items: (items) => items.map((i) => (i.id === id ? { ...i, unread: i.unread !== true } : i)), last: `Marked ${title} ${$.model.items.find((i) => i.id === id)?.unread === true ? "read" : "unread"}.` })
		},
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			SwipeList(h, {
				key: "inbox",
				props: {
					label: "Inbox",
					items: model.items,
					left: { id: "archive", label: "Archive", tone: "success", removes: true },
					right: { id: "read", label: "Read", tone: "info" },
					empty: "Inbox zero.",
				},
				onEmit: { Acted: ({ id, action }) => Message.Acted({ id, action }) },
			}),
			h.p.attrs({ role: "status", ...sx(styles.note) }).children(model.last === "" ? "Swipe a row on a phone, or hover it for its buttons." : model.last),
		),
})

export const example = { title: "Inbox" }
