import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { ActionToolbar } from "../../../../src/ActionToolbar.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { display: "grid", gap: space.md, inlineSize: "min(100%, 40rem)" },
	status: { margin: 0, fontSize: font.sm, color: color.muted, minBlockSize: "1.4em" },
})

const Message = UiSchema.TaggedEnum({ Pressed: { value: Schema.String } })

const said: Readonly<Record<string, string>> = {
	assign: "Choose who takes the 3 issues.",
	label: "Pick labels for the 3 issues.",
	archive: "Archived 3 issues.",
	delete: "Deleting 3 issues needs a confirm.",
	clear: "Selection cleared.",
}

// an issue list's actions on the selected rows, with the count first and Clear at the far end
export const SelectedIssues = Html.component({
	name: "SelectedIssues",
	model: Schema.Struct({ last: Schema.String }),
	message: Message,
}).make({
	init: () => ({ last: "" }),
	update: { Pressed: ($, { value }) => $.evolve({ last: said[value] ?? "" }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			ActionToolbar(h, {
				label: "Selected issues",
				framed: true,
				onPress: (value) => Message.Pressed({ value }),
				items: [
					{ kind: "text", text: "3 selected" },
					{ kind: "separator" },
					{ value: "assign", label: "Assign" },
					{ value: "label", label: "Label" },
					{ value: "archive", label: "Archive" },
					{ value: "move", label: "Move", disabled: true },
					{ value: "delete", label: "Delete", tone: "danger" },
					{ kind: "spacer" },
					{ value: "clear", label: "Clear" },
				],
			}),
			h.p.attrs({ role: "status", ...sx(styles.status) }).children(model.last),
		),
})

export const example = {
	title: "Actions on selected rows",
	description: "A `text` item says what's acted on; a `spacer` pushes Clear to the end. A disabled button stays in the arrow keys' order so it can be found.",
	order: 1,
}
