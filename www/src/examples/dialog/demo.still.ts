import type { Html } from "effect/ui/html"
import { Button } from "../../../../src/Button.ts"
import { DialogPreview } from "../../../../src/Dialog.ts"

// The dialog the demo opens, drawn at rest under its trigger.
export const ArchiveDialogStill = <M>(h: Html.H<M>) =>
	DialogPreview(h, {
		title: "Archive this project?",
		description: "Its issues and run history stay available to search. You can restore it any time.",
		size: "sm",
		children: [],
		footer: [Button(h, { emphasis: "outline" }).children("Cancel"), Button(h, { tone: "danger" }).children("Archive")],
	})
