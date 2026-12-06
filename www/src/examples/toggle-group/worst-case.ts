import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { sx } from "../../../../src/Sx.ts"
import { ToggleGroup } from "../../../../src/ToggleGroup.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel } from "../_shared/worst-case.ts"

// a narrow column: a German compound, a long label, emoji, Chinese, Arabic, one letter, and a disabled one
const styles = stylex.create({
	frame: { display: "grid", gap: space.md, inlineSize: "min(100%, 280px)" },
})

const columns = [
	{ value: "german", label: germanLabel },
	{ value: "long", label: "Customer lifetime value (net of refunds)" },
	{ value: "emoji", label: "🔥 Hot" },
	{ value: "cjk", label: "负责人" },
	{ value: "rtl", label: "تاريخ الاستحقاق" },
	{ value: "one", label: "#" },
	{ value: "off", label: "Archived workspaces", disabled: true },
]

const Message = UiSchema.TaggedEnum({ ChangedColumns: { columns: Schema.Array(Schema.String) } })

export const ToggleGroupWorstCase = Html.component({
	name: "ToggleGroupWorstCase",
	model: Schema.Struct({ columns: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ columns: ["german", "cjk", "rtl"] }),
	update: { ChangedColumns: ($, { columns }) => $.evolve({ columns }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			ToggleGroup(h, {
				label: "Columns",
				multiple: true,
				value: model.columns,
				items: columns,
				onChange: (next) => Message.ChangedColumns({ columns: next }),
			}),
		),
})

export const example = { title: "Worst case" }
