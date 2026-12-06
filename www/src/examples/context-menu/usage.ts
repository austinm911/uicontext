import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { ContextMenu, ContextMenuState } from "../../../../src/ContextMenu.ts"

const Message = UiSchema.TaggedEnum({
	ChangedMenu: { menu: ContextMenuState },
	Picked: { value: Schema.String, file: Schema.NullOr(Schema.String) },
})

export const FileMenu = (h: Html.H<typeof Message.Type>, menu: ContextMenuState) =>
	ContextMenu(h, {
		state: menu,
		onStateChange: (next) => Message.ChangedMenu({ menu: next }),
		entries: [
			{ _tag: "Item", value: "rename", label: "Rename", shortcut: "f2" },
			{ _tag: "Separator" },
			{ _tag: "Item", value: "trash", label: "Move to trash", tone: "danger" },
		],
		onSelect: (event, file) => (event._tag === "RequestedPick" ? Message.Picked({ value: event.value, file }) : undefined),
		view: (area) => area(h.div, "report").children("Report.pdf"),
	})
