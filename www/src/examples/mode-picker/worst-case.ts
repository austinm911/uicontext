import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { type Mode, ModePicker } from "../../../../src/ModePicker.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longTitle } from "../_shared/worst-case.ts"

export const example = {
	title: "Worst case",
	description: "A long mode name, a word with nowhere to break, Japanese and Arabic, a one-letter mode and 12 in all; one mode only; and no modes at all.",
}

const modes: ReadonlyArray<Mode> = [
	{ id: "long", label: "Work through it step by step and ask before anything leaves the workspace", description: longTitle },
	{ id: "de", label: germanLabel, description: "Prüft und ändert Benachrichtigungseinstellungen" },
	{ id: "ja", label: "質問", description: "読めるものから答え、何も変更しません" },
	{ id: "ar", label: "اسأل", description: "يجيب مما يمكنه قراءته ولا يغير شيئًا" },
	{ id: "x", label: "X", description: "🧪" },
	...Array.from({ length: 7 }, (_, i): Mode => ({ id: `m${i}`, label: `Mode ${i + 1}`, description: "Does one thing" })),
]

const Message = UiSchema.TaggedEnum({ PickedMode: { mode: Schema.String } })

const styles = stylex.create({
	rows: { display: "grid", gap: space.lg },
	row: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.lg, minWidth: 0 },
	note: { minWidth: 0, color: color.muted, fontSize: font.sm },
})

export const ModePickerWorstCase = Html.component({
	name: "ModePickerWorstCase",
	model: Schema.Struct({ mode: Schema.String }),
	message: Message,
}).make({
	init: () => ({ mode: "long" }),
	update: { PickedMode: ($, { mode }) => $.evolve({ mode }) },
	view: (h, model) => h.div.attrs(sx(styles.rows)).children(
		h.div.attrs(sx(styles.row)).children(
			ModePicker(h, { key: "many", modes, value: model.mode, onChange: (mode) => Message.PickedMode({ mode }) }),
			h.span.attrs({ role: "status", ...sx(styles.note) }).children(modes.find((m) => m.id === model.mode)?.description ?? ""),
		),
		ModePicker(h, { key: "one", modes: [{ id: "ask", label: "Ask", description: "Answers; changes nothing" }], value: "ask", size: "md", onChange: (mode) => Message.PickedMode({ mode }) }),
		ModePicker(h, { key: "none", modes: [], value: "work", onChange: (mode) => Message.PickedMode({ mode }) }),
	),
})
