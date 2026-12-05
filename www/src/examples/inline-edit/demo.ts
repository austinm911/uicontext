import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { InlineEdit } from "../../../../src/InlineEdit.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	page: { display: "grid", gap: space.xs, inlineSize: "min(100%, 32rem)" },
	meta: { margin: 0, fontSize: font.sm, color: color.muted },
})

const Message = UiSchema.TaggedEnum({ Renamed: { value: Schema.String }, ChangedSummary: { value: Schema.String } })

// a project's header: its name and summary change where they sit
export const ProjectHeader = Html.component({
	name: "ProjectHeader",
	model: Schema.Struct({ name: Schema.String, summary: Schema.String, saves: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ name: "Checkout redesign", summary: "", saves: 0 }),
	update: {
		Renamed: ($, { value }) => $.evolve({ name: value, saves: (n) => n + 1 }),
		ChangedSummary: ($, { value }) => $.evolve({ summary: value, saves: (n) => n + 1 }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.page)).children(
			InlineEdit(h, { key: "name", props: { value: model.name, label: "Project name", size: "title", maxLength: 80 }, onEmit: { Committed: ({ value }) => Message.Renamed({ value }) } }),
			InlineEdit(h, {
				key: "summary",
				props: { value: model.summary, label: "Summary", placeholder: "Add a one-line summary", allowEmpty: true, maxLength: 140 },
				onEmit: { Committed: ({ value }) => Message.ChangedSummary({ value }) },
			}),
			h.p.attrs({ role: "status", dir: "auto", ...sx(styles.meta) }).children(model.saves === 0 ? "Press the name to rename it." : `Saved ${model.saves === 1 ? "once" : `${model.saves} times`}.`),
		),
})

export const example = { title: "A project's name and summary" }
