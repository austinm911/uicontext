import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { ImageAnnotator, ImageNote } from "../../../../src/ImageAnnotator.ts"
import { sx } from "../../../../src/Sx.ts"
import { checkoutScreen } from "../_shared/checkout-screen.ts"
import { aleksandra, bot, christopher, fox, germanLabel, j, longTitle, longUrl, xiuying } from "../_shared/worst-case.ts"

// A crowded review: 128 notes, so pins pass 100 and pile up on one spot and in the corners; a long
// note, a link with nowhere to break, Arabic and Chinese, a note with no author or time, and the
// longest names. A third of them are resolved.
const styles = stylex.create({ wrap: { inlineSize: "100%" } })

const named: ReadonlyArray<ImageNote> = [
	{ id: "long", x: 0.33, y: 0.75, author: christopher.name, when: "2 years ago", text: `${longTitle}. ${longTitle}.` },
	{ id: "url", x: 0.31, y: 0.44, author: aleksandra.name, when: "1h ago", text: longUrl },
	{ id: "german", x: 0.5, y: 0.5, author: j.name, when: "Just now", text: germanLabel },
	{ id: "ar", x: 0.9, y: 0.6, author: "ليلى حداد", when: "أمس", text: "يجب أن يظهر سطر الضريبة حتى عندما تكون صفرًا." },
	{ id: "zh", x: 0.1, y: 0.2, author: xiuying.name, when: "3天前", text: "支付按钮看起来像是禁用状态。" },
	{ id: "bare", x: 0, y: 0, text: "x" },
	{ id: "corner", x: 1, y: 1, author: fox.name, text: "🔥", resolved: true },
	{ id: "agent", x: 0.98, y: 0.02, author: bot.name, when: "5m ago", text: "Contrast is 2.9:1 here; it needs 4.5:1." },
]

const pile: ReadonlyArray<ImageNote> = Array.from({ length: 120 }, (_, i) => ({
	id: `pile-${i}`, x: 0.6 + (i % 4) * 0.004, y: 0.3 + Math.floor(i / 4) * 0.002, author: [j.name, fox.name, xiuying.name][i % 3]!, when: `${i + 1}m ago`,
	text: `Note ${i + 1}`, ...(i % 3 === 0 && { resolved: true }),
}))

const Message = UiSchema.TaggedEnum({
	Added: { x: Schema.Number, y: Schema.Number, text: Schema.String },
	Resolved: { id: Schema.String, resolved: Schema.Boolean },
})

export const ImageAnnotatorWorstCase = Html.component({
	name: "ImageAnnotatorWorstCase",
	model: Schema.Struct({ notes: Schema.Array(ImageNote), next: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ notes: [...named, ...pile], next: 1 }),
	update: {
		Added: ($, { x, y, text }) => $.evolve({ notes: [...$.model.notes, { id: `new-${$.model.next}`, x, y, text, author: christopher.name, when: "Just now" }], next: $.model.next + 1 }),
		Resolved: ($, { id, resolved }) => $.evolve({ notes: $.model.notes.map((n) => (n.id === id ? { ...n, resolved } : n)) }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			ImageAnnotator(h, {
				key: "worst",
				props: { label: longTitle, src: checkoutScreen, alt: "A checkout page: a card form with a Pay button, and the order beside it", notes: model.notes },
				onEmit: {
					RequestedAdd: ({ x, y, text }) => Message.Added({ x, y, text }),
					RequestedResolve: ({ id, resolved }) => Message.Resolved({ id, resolved }),
				},
			}),
		),
})

export const example = { title: "Worst case" }
