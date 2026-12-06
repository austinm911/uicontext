import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Chip, ChipList } from "../../../../src/Chip.ts"
import { ColorDot } from "../../../../src/ColorDot.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { aleksandra, germanLabel, longEmail, longTitle, longUrl } from "../_shared/worst-case.ts"

// a narrow column: removable filters with a long title, a hard name, an address with nowhere to
// break and a German compound; toggles in Chinese, Arabic and emoji; links; and a one-letter tag
const styles = stylex.create({
	wrap: { display: "grid", gap: space.md, inlineSize: "min(100%, 260px)" },
	group: { display: "grid", gap: space.xs },
	label: { fontSize: font.xs, fontWeight: 500, color: color.muted },
	said: { margin: 0, fontSize: font.sm, color: color.muted },
})

const allFilters = [
	{ id: "title", label: `Title: ${longTitle}` },
	{ id: "assignee", label: `Assignee: ${aleksandra.name}` },
	{ id: "email", label: `Reporter: ${longEmail}` },
	{ id: "label", label: `Label: ${germanLabel}`, color: "#ffffff" },
]
const quick = ["未分配", "بانتظار العميل", "📎 Has attachments", "X"]

const Filter = Schema.Struct({ id: Schema.String, label: Schema.String, color: Schema.optional(Schema.String) })
const Message = UiSchema.TaggedEnum({ Cleared: { id: Schema.String }, Toggled: { name: Schema.String } })

export const ChipWorstCase = Html.component({
	name: "ChipWorstCase",
	model: Schema.Struct({ filters: Schema.Array(Filter), quick: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ filters: allFilters, quick: ["بانتظار العميل"] }),
	update: {
		Cleared: ($, { id }) => $.evolve({ filters: (f) => f.filter((x) => x.id !== id) }),
		Toggled: ($, { name }) => $.evolve({ quick: (q) => (q.includes(name) ? q.filter((x) => x !== name) : [...q, name]) }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			h.div.attrs(sx(styles.group)).children(
				h.span.attrs(sx(styles.label)).children("Applied"),
				model.filters.length === 0
					? h.p.attrs(sx(styles.said)).children("No filters. Showing all 10,000 issues.")
					: ChipList(h, { label: "Applied filters" }, model.filters.map((f) =>
						Chip(h, { label: f.label, ...(f.color === undefined ? {} : { icon: ColorDot(h, { color: f.color }) }), onRemove: Message.Cleared({ id: f.id }) }))),
			),
			h.div.attrs(sx(styles.group)).children(
				h.span.attrs(sx(styles.label)).children("Quick filters"),
				ChipList(h, { label: "Quick filters" }, quick.map((name) => Chip(h, { label: name, selected: model.quick.includes(name), onPress: Message.Toggled({ name }) }))),
			),
			h.div.attrs(sx(styles.group)).children(
				h.span.attrs(sx(styles.label)).children("Links and tags"),
				ChipList(h, { label: "Links and tags" }, [
					Chip(h, { label: longUrl, href: longUrl }),
					Chip(h, { label: "1,284 more", href: "#more" }),
					Chip(h, { label: "A" }),
				]),
			),
		),
})

export const example = { title: "Worst case", uses: "color-dot" }
