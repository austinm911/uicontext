import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Tabs } from "../../../../src/Tabs.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longUrl } from "../_shared/worst-case.ts"

const styles = stylex.create({
	rows: { display: "grid", gap: space.xxl, inlineSize: "min(100%, 22rem)" },
	panel: { margin: 0, color: color.muted, fontSize: font.sm, overflowWrap: "anywhere" },
})

// more tabs than room: a German compound, "X", emoji, Arabic and Japanese labels, counts of 0, 1 and
// 1,284,567, a disabled tab, and a panel holding a URL with nowhere to break; then underlined
const items = [
	{ value: "x", label: "X" },
	{ value: "inbox", label: "Inbox", count: 1_284_567 },
	{ value: "de", label: germanLabel, count: 1 },
	{ value: "drafts", label: "Drafts", count: 0 },
	{ value: "ar", label: "الرسائل المؤرشفة" },
	{ value: "ja", label: "送信済み", glyph: "📤" },
	{ value: "spam", label: "Spam", disabled: true },
	{ value: "link", label: "Links" },
]

const Message = UiSchema.TaggedEnum({ Selected: { which: Schema.String, value: Schema.String } })

export const TabsWorstCase = Html.component({
	name: "TabsWorstCase",
	model: Schema.Struct({ segmented: Schema.String, underline: Schema.String }),
	message: Message,
}).make({
	init: () => ({ segmented: "link", underline: "de" }),
	update: { Selected: ($, { which, value }) => $.evolve({ segmented: which === "segmented" ? value : $.model.segmented, underline: which === "underline" ? value : $.model.underline }) },
	view: (h, model) => {
		const panel = (value: string) =>
			h.p.attrs({ dir: "auto", ...sx(styles.panel) }).children(value === "link" ? longUrl : items.find((item) => item.value === value)?.label ?? "")
		return h.div.attrs(sx(styles.rows)).children(
			h.div.key("segmented").children(Tabs(h, { label: "Mail", value: model.segmented, items, panelMode: "shared", onChange: (value) => Message.Selected({ which: "segmented", value }), panel })),
			h.div.key("underline").children(Tabs(h, { label: "Mail, underlined", value: model.underline, items, variant: "underline", panelMode: "shared", onChange: (value) => Message.Selected({ which: "underline", value }), panel })),
		)
	},
})

export const example = { title: "Worst case" }
