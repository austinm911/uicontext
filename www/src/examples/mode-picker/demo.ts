import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { type Mode, ModePicker } from "../../../../src/kit/ModePicker.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "Work or Ask",
	description: "The button names the current mode; the menu says what each is for and ticks the current one. Arrow keys move, Enter picks.",
	order: 1,
}

const modes: ReadonlyArray<Mode> = [
	{ id: "work", label: "Work", description: "Does the task in your apps and hands back a file" },
	{ id: "ask", label: "Ask", description: "Answers from what it can read; changes nothing" },
	{ id: "plan", label: "Plan", description: "Writes the plan and waits for your go" },
]

const Message = UiSchema.TaggedEnum({ PickedMode: { mode: Schema.String } })

const styles = stylex.create({
	row: { display: "flex", alignItems: "center", gap: space.lg },
	note: { color: color.muted, fontSize: font.sm },
})

export const Modes = Html.component({
	name: "ModePickerExample",
	model: Schema.Struct({ mode: Schema.String }),
	message: Message,
}).make({
	init: () => ({ mode: "work" }),
	update: { PickedMode: ($, { mode }) => $.evolve({ mode }) },
	view: (h, model) => h.div.attrs(sx(styles.row)).children(
		ModePicker(h, { modes, value: model.mode, onPick: (mode) => Message.PickedMode({ mode }) }),
		h.span.attrs({ role: "status", ...sx(styles.note) }).children(modes.find((m) => m.id === model.mode)?.description ?? ""),
	),
})
