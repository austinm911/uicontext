import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Button, buttonStyle } from "../../../../src/Button.ts"
import { Dialog, DialogBody } from "../../../../src/Dialog.ts"
import { sx } from "../../../../src/Sx.ts"

const Message = UiSchema.TaggedEnum({ ChangedShare: { open: Schema.Boolean } })

// `open` lives in your Model; the trigger, Escape and the Done button ask to change it
export const ShareDialog = (h: Html.H<typeof Message.Type>, open: boolean) =>
	Dialog(h, {
		open,
		onOpenChange: (open) => Message.ChangedShare({ open }),
		title: "Share this view",
		trigger: (dialog) => dialog.trigger(h.button).attrs({ type: "button", ...sx(...buttonStyle()) }).children("Share"),
		children: DialogBody(h, [h.p.children("Anyone in Northwind can open it.")]),
		footer: [Button(h).on("click", Message.ChangedShare({ open: false })).children("Done")],
	})
