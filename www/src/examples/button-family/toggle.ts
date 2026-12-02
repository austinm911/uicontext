import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Toggle } from "../../../../src/Button.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({
	bar: { display: "flex", gap: 4 },
})

const Mark = Schema.Literals(["bold", "italic", "code"])
type Mark = typeof Mark.Type
const Message = UiSchema.TaggedEnum({ ClickedMark: { mark: Mark } })

export const FormatToggles = Html.component({
	name: "FormatToggles",
	model: Schema.Struct({ marks: Schema.Array(Mark) }),
	message: Message,
}).make({
	init: () => ({ marks: ["bold"] }),
	update: {
		ClickedMark: ($, { mark }) => $.evolve({ marks: (marks) => (marks.includes(mark) ? marks.filter((m) => m !== mark) : [...marks, mark]) }),
	},
	view: (h, { marks }) =>
		h.div.attrs({ role: "toolbar", "aria-label": "Formatting", ...sx(styles.bar) }).children(
			([["bold", "Bold"], ["italic", "Italic"], ["code", "Code"]] as const).map(([mark, label]) =>
				// aria-pressed follows the Model; the toggle never flips itself
				Toggle(h, { pressed: marks.includes(mark), size: "sm" }).key(mark).on("click", Message.ClickedMark({ mark })).children(label)),
		),
})

export const example = { title: "Toggle", description: "A button that stays pressed: `pressed` comes from your Model and a click asks to flip it.", order: 1 }
