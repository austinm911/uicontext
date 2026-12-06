import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { moveItem, SortableList } from "../../../../src/SortableList.ts"
import { sx } from "../../../../src/Sx.ts"
import { christopher, germanLabel, longTitle, longUrl } from "../_shared/worst-data.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 24rem)" } })

const Goal = Schema.Struct({ id: Schema.String, title: Schema.String, owner: Schema.optional(Schema.String), points: Schema.optional(Schema.Number) })
const Message = UiSchema.TaggedEnum({ Reordered: { from: Schema.Number, to: Schema.Number } })

// a long title, a URL and a German compound with nowhere to break, "x" with no owner or points,
// Arabic and Japanese, emoji, huge points, and 120 rows so the numbers run to three digits
const first = [
	{ id: "long", title: longTitle, owner: christopher.name, points: 1284 },
	{ id: "url", title: longUrl, owner: "Platform", points: 0 },
	{ id: "de", title: germanLabel, owner: "Plattforminfrastrukturentwicklung", points: 1 },
	{ id: "x", title: "x" },
	{ id: "ar", title: "تصدير سجل التدقيق", owner: "المنصة", points: 8 },
	{ id: "ja", title: "受信トレイの要約", owner: "AI", points: 13 },
	{ id: "emoji", title: "🚀🚀🚀", points: 99999 },
]

export const SortableListWorstCase = Html.component({
	name: "SortableListWorstCase",
	model: Schema.Struct({ goals: Schema.Array(Goal) }),
	message: Message,
}).make({
	init: () => ({ goals: [...first, ...Array.from({ length: 113 }, (_, i) => ({ id: `g${i}`, title: `Backlog item ${i + 8}`, owner: "Apps", points: 3 }))] }),
	update: { Reordered: ($, { from, to }) => $.evolve({ goals: (g) => moveItem(g, from, to) }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			SortableList(h, {
				label: "Priorities",
				numbered: true,
				items: model.goals.map((g) => ({
					id: g.id,
					label: g.title,
					...(g.owner === undefined ? {} : { description: g.owner }),
					...(g.points === undefined ? {} : { meta: `${g.points.toLocaleString("en")} pts` }),
				})),
				onReorder: (from, to) => Message.Reordered({ from, to }),
			}),
		),
})

export const example = { title: "Worst case" }
