import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { ActionToolbar } from "../../../../src/ActionToolbar.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { germanLabel } from "../_shared/worst-data.ts"

// a narrow toolbar that has to wrap: a huge count, a German compound, a long label, emoji, Chinese,
// Arabic, a one-letter button and a disabled one
const styles = stylex.create({
	wrap: { display: "grid", gap: space.md, inlineSize: "min(100%, 300px)" },
	status: { margin: 0, fontSize: font.sm, color: color.muted, minBlockSize: "1.4em" },
})

const Message = UiSchema.TaggedEnum({ Pressed: { value: Schema.String } })

export const ActionToolbarWorstCase = Html.component({
	name: "ActionToolbarWorstCase",
	model: Schema.Struct({ last: Schema.String }),
	message: Message,
}).make({
	init: () => ({ last: "" }),
	update: { Pressed: ($, { value }) => $.evolve({ last: `Pressed ${value}` }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			ActionToolbar(h, {
				label: "Selected rows",
				framed: true,
				onPress: (value) => Message.Pressed({ value }),
				items: [
					{ kind: "text", text: "10,000 selected" },
					{ kind: "separator" },
					{ value: "german", label: germanLabel },
					{ value: "move", label: "Move to another workspace and notify the owners", shortcut: "mod+shift+m" },
					{ value: "emoji", label: "🏷️ Label" },
					{ value: "cjk", label: "归档" },
					{ value: "rtl", label: "تعيين" },
					{ value: "x", label: "X", disabled: true },
					{ kind: "spacer" },
					{ value: "delete", label: "Delete permanently", tone: "danger" },
				],
			}),
			h.p.attrs({ role: "status", ...sx(styles.status) }).children(model.last),
		),
})

export const example = { title: "Worst case" }
