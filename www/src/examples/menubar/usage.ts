import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Menubar, MenubarState } from "../../../../src/Menubar.ts"

const Message = UiSchema.TaggedEnum({ ChangedMenus: { state: MenubarState }, RequestedPick: { value: Schema.String } })

export const AppMenus = (h: Html.H<typeof Message.Type>, state: MenubarState) =>
	Menubar(h, {
		label: "App",
		menus: [
			{ name: "File", entries: [{ _tag: "Item", value: "new", label: "New", shortcut: "mod+n" }] },
			{ name: "Edit", entries: [{ _tag: "Item", value: "undo", label: "Undo", shortcut: "mod+z" }] },
		],
		state,
		onState: (next) => Message.ChangedMenus({ state: next }),
		onSelect: (event) => (event._tag === "RequestedPick" ? Message.Picked({ value: event.value }) : undefined),
	})
