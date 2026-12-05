import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { showToast, Toaster, ToastProvider } from "../../../../src/Toast.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", justifyItems: "center", gap: space.lg },
	status: { margin: 0, fontSize: font.sm, color: color.muted },
})

const ArchiveMessage = UiSchema.TaggedEnum({ ClickedArchive: {} })

// Inside the Toaster: archiving shows a toast whose id names what was archived.
const ArchiveButton = Html.component({
	name: "ArchiveButton",
	model: Schema.Struct({ count: Schema.Number }),
	message: ArchiveMessage,
}).make({
	init: () => ({ count: 0 }),
	update: {
		ClickedArchive: ($) =>
			$.evolve({ count: (n) => n + 1 }).send(ToastProvider, showToast({
				id: `archived:${$.model.count + 1}`,
				title: "Issue archived",
				description: "ENG-142 moved to the archive.",
			})),
	},
	view: (h) => Button(h).on("click", ArchiveMessage.ClickedArchive()).children("Archive issue"),
})

const Message = UiSchema.TaggedEnum({ ClickedUndo: { id: Schema.String } })

export const UndoToast = Html.component({
	name: "UndoToast",
	model: Schema.Struct({ restored: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ restored: 0 }),
	update: { ClickedUndo: ($) => $.evolve({ restored: (n) => n + 1 }) },
	view: (h, { restored }) =>
		h.div.attrs(sx(styles.stack)).children(
			Toaster(h, {
				// the action closes the toast and tells the app which one it was
				action: (toast) => (toast.id.startsWith("archived:") ? { label: "Undo", message: Message.ClickedUndo({ id: toast.id }) } : undefined),
				children: [ArchiveButton(h, {})],
			}),
			h.p.attrs({ role: "status", ...sx(styles.status) }).children(
				restored === 0 ? "Undo restores the issue." : `Restored ${restored} ${restored === 1 ? "issue" : "issues"}.`,
			),
		),
})

export const example = {
	title: "With an Undo action",
	description: "`action` adds a button to the toasts it chooses. It closes the toast and sends your message with the toast's id.",
	order: 1,
}
