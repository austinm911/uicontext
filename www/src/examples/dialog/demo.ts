import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { Dialog, DialogFooter, DialogHeader } from "../../../../src/Dialog.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({
	body: { display: "grid", gap: 20 },
})

const Message = UiSchema.TaggedEnum({
	ClickedArchive: {},
	ClickedCancel: {},
	ClickedConfirm: {},
})

export const ArchiveDialog = Html.component({
	name: "ArchiveDialog",
	model: Schema.Struct({ open: Schema.Boolean, archived: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ open: false, archived: false }),
	update: {
		ClickedArchive: ($) => $.evolve({ open: true }),
		ClickedCancel: ($) => $.evolve({ open: false }),
		ClickedConfirm: ($) => $.evolve({ open: false, archived: true }),
	},
	view: (h, { open, archived }) =>
		h.div.children(
			Button(h, { emphasis: "outline" }).on("click", Message.ClickedArchive()).children(archived ? "Archived" : "Archive project…"),
			Dialog(h, {
				open,
				onClose: Message.ClickedCancel(),
				labelledBy: "archive-title",
				describedBy: "archive-description",
				size: "sm",
				children: [
					h.div.attrs(sx(styles.body)).children(
						DialogHeader(h, {
							title: "Archive this project?",
							titleId: "archive-title",
							description: "Its issues and run history stay available to search. You can restore it any time.",
							descriptionId: "archive-description",
						}),
						DialogFooter(h, [
							Button(h, { emphasis: "outline" }).on("click", Message.ClickedCancel()).children("Cancel"),
							Button(h, { tone: "danger" }).on("click", Message.ClickedConfirm()).children("Archive"),
						]),
					),
				],
			}),
		),
})

export const example = { title: "Confirm an action" }
