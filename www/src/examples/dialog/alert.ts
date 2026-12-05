import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { Dialog } from "../../../../src/Dialog.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", justifyItems: "center", gap: space.lg },
	note: { margin: 0, color: color.muted, fontSize: font.sm },
})

const Message = UiSchema.TaggedEnum({
	ClickedDelete: {},
	ClickedKeep: {},
	ClickedConfirm: {},
})

export const DeleteViewAlert = Html.component({
	name: "DeleteViewAlert",
	model: Schema.Struct({ open: Schema.Boolean, deleted: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ open: false, deleted: false }),
	update: {
		ClickedDelete: ($) => $.evolve({ open: true }),
		ClickedKeep: ($) => $.evolve({ open: false }),
		ClickedConfirm: ($) => $.evolve({ open: false, deleted: true }),
	},
	view: (h, { open, deleted }) =>
		h.div.attrs(sx(styles.stack)).children(
			Button(h, { tone: "danger", emphasis: "soft" }).disabled(deleted).on("click", Message.ClickedDelete()).children("Delete view…"),
			h.p.attrs({ role: "status", ...sx(styles.note) }).children(deleted ? "“Overdue invoices” was deleted." : "“Overdue invoices”, shared with 6 people"),
			// an alert dialog waits for an answer: a click outside doesn't dismiss it, Escape still does
			Dialog(h, {
				open,
				alert: true,
				onOpenChange: () => Message.ClickedKeep(),
				title: "Delete “Overdue invoices”?",
				description: "The 6 people it's shared with lose it too. The invoices themselves aren't deleted.",
				size: "sm",
				children: [],
				footer: [
					Button(h, { emphasis: "outline" }).attr("autofocus", "").on("click", Message.ClickedKeep()).children("Keep view"),
					Button(h, { tone: "danger" }).on("click", Message.ClickedConfirm()).children("Delete view"),
				],
			}),
		),
})

export const example = {
	title: "Alert",
	description: "For a destructive confirmation: `alert` makes it an alertdialog, and focus starts on the safe choice.",
	order: 2,
}
