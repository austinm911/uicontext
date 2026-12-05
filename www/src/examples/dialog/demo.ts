import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Button, buttonStyle } from "../../../../src/Button.ts"
import { Dialog } from "../../../../src/Dialog.ts"
import { sx } from "../../../../src/Sx.ts"

const Message = UiSchema.TaggedEnum({
	ChangedOpen: { open: Schema.Boolean },
	ClickedConfirm: {},
})

export const ArchiveDialog = Html.component({
	name: "ArchiveDialog",
	model: Schema.Struct({ open: Schema.Boolean, archived: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ open: false, archived: false }),
	update: {
		ChangedOpen: ($, { open }) => $.evolve({ open }),
		ClickedConfirm: ($) => $.evolve({ open: false, archived: true }),
	},
	view: (h, { open, archived }) =>
		Dialog(h, {
			open,
			onOpenChange: (open) => Message.ChangedOpen({ open }),
			title: "Archive this project?",
			description: "Its issues and run history stay available to search. You can restore it any time.",
			size: "sm",
			// the trigger opens it and takes focus back when it closes
			trigger: (dialog) =>
				dialog
					.trigger(h.button)
					.attrs({ type: "button", ...sx(...buttonStyle({ emphasis: "outline" })) })
					.children(archived ? "Archived" : "Archive project…"),
			children: [],
			footer: [
				Button(h, { emphasis: "outline" }).on("click", Message.ChangedOpen({ open: false })).children("Cancel"),
				Button(h, { tone: "danger" }).on("click", Message.ClickedConfirm()).children("Archive"),
			],
		}),
})

export const example = { title: "Confirm an action" }
