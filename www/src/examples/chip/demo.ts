import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Chip, ChipList } from "../../../../src/Chip.ts"
import { ColorDot } from "../../../../src/ColorDot.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { display: "grid", gap: space.md, inlineSize: "min(100%, 34rem)" },
	group: { display: "grid", gap: space.xs },
	label: { fontSize: font.xs, fontWeight: 500, color: color.muted },
	said: { margin: 0, fontSize: font.sm, color: color.muted, fontVariantNumeric: "tabular-nums" },
})

const Filter = Schema.Struct({ id: Schema.String, label: Schema.String, color: Schema.optional(Schema.String) })
const allFilters = [
	{ id: "status", label: "Status: Open" },
	{ id: "assignee", label: "Assignee: Ada Okafor" },
	{ id: "label", label: "Label: Billing", color: "#ea580c" },
	{ id: "priority", label: "Priority: Urgent or High" },
]
const quick = ["Unassigned", "Created by me", "Has attachments", "Waiting on customer"]

const Message = UiSchema.TaggedEnum({ Cleared: { id: Schema.String }, ClearedAll: {}, Toggled: { name: Schema.String } })

// an issue list's filters: what's applied, each removable, and quick filters that toggle
export const IssueFilters = Html.component({
	name: "IssueFilters",
	model: Schema.Struct({ filters: Schema.Array(Filter), quick: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ filters: allFilters, quick: ["Unassigned"] }),
	update: {
		Cleared: ($, { id }) => $.evolve({ filters: (f) => f.filter((x) => x.id !== id) }),
		ClearedAll: ($) => $.evolve({ filters: [] }),
		Toggled: ($, { name }) => $.evolve({ quick: (q) => (q.includes(name) ? q.filter((x) => x !== name) : [...q, name]) }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			h.div.attrs(sx(styles.group)).children(
				h.span.attrs(sx(styles.label)).children("Applied"),
				model.filters.length === 0
					? h.p.attrs(sx(styles.said)).children("No filters. Showing all 1,284 issues.")
					: ChipList(h, { label: "Applied filters" }, [
						...model.filters.map((f) => Chip(h, { label: f.label, ...(f.color === undefined ? {} : { icon: ColorDot(h, { color: f.color }) }), onRemove: Message.Cleared({ id: f.id }) })),
						Chip(h, { label: "Clear all", onPress: Message.ClearedAll() }),
					]),
			),
			h.div.attrs(sx(styles.group)).children(
				h.span.attrs(sx(styles.label)).children("Quick filters"),
				ChipList(h, { label: "Quick filters" }, quick.map((name) => Chip(h, { label: name, selected: model.quick.includes(name), onPress: Message.Toggled({ name }) }))),
			),
			h.p.attrs({ role: "status", ...sx(styles.said) }).children(`Filters on: ${model.filters.length + model.quick.length}`),
		),
})

export const example = { title: "Filters", uses: "color-dot" }
