import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Button } from "../../../../src/Button.ts"
import { Dialog, DialogFooter, DialogHeader } from "../../../../src/Dialog.ts"

const Message = UiSchema.TaggedEnum({ ClickedOpen: {}, ClickedClose: {} })

// `open` lives in your Model: ClickedOpen sets it, ClickedClose clears it
export const ShareDialog = (h: Html.H<typeof Message.Type>, open: boolean) =>
	h.div.children(
		Button(h).on("click", Message.ClickedOpen()).children("Share"),
		Dialog(h, {
			open,
			onClose: Message.ClickedClose(),
			labelledBy: "share-title",
			children: [
				DialogHeader(h, { title: "Share this view", titleId: "share-title" }),
				DialogFooter(h, [Button(h).on("click", Message.ClickedClose()).children("Done")]),
			],
		}),
	)
