import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Menubar, menubarClosed, MenubarState } from "../../../../src/Menubar.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { display: "grid", gap: space.sm, inlineSize: "min(100%, 34rem)" },
	said: { margin: 0, fontSize: font.sm, color: color.muted },
})

const Message = UiSchema.TaggedEnum({ ChangedMenus: { state: MenubarState }, RequestedPick: { value: Schema.String }, Snapped: { checked: Schema.Boolean } })

// a design tool's compact bar, framed, with one menu that can't be used yet
export const CanvasMenus = Html.component({
	name: "CanvasMenus",
	model: Schema.Struct({ menus: MenubarState, snap: Schema.Boolean, said: Schema.String }),
	message: Message,
}).make({
	init: () => ({ menus: menubarClosed, snap: true, said: "" }),
	update: {
		ChangedMenus: ($, { state }) => $.evolve({ menus: state }),
		RequestedPick: ($, { value }) => $.evolve({ said: `${value}.` }),
		Snapped: ($, { checked }) => $.evolve({ snap: checked, said: checked ? "Snapping to grid." : "Free placement." }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			Menubar(h, {
				key: "canvas",
				label: "Canvas",
				framed: true,
				menus: [
					{
						name: "Object",
						entries: [
							{ _tag: "Item", value: "Grouped", label: "Group", shortcut: "mod+g" },
							{ _tag: "Item", value: "Ungrouped", label: "Ungroup", shortcut: "mod+shift+g" },
							{ _tag: "Separator" },
							{ _tag: "Label", label: "Order" },
							{ _tag: "Item", value: "Brought to front", label: "Bring to front", shortcut: "mod+shift+]" },
							{ _tag: "Item", value: "Sent to back", label: "Send to back", shortcut: "mod+shift+[" },
						],
					},
					{
						name: "Arrange",
						entries: [
							{ _tag: "Item", value: "Aligned left", label: "Align left" },
							{ _tag: "Item", value: "Centered", label: "Align centers" },
							{ _tag: "Item", value: "Spaced evenly", label: "Distribute evenly" },
							{ _tag: "Separator" },
							{ _tag: "Checkbox", value: "snap", label: "Snap to grid", checked: model.snap },
						],
					},
					{ name: "Plugins", entries: [], disabled: true },
				],
				state: model.menus,
				onState: (state) => Message.ChangedMenus({ state }),
				onSelect: (event) => (event._tag === "RequestedToggle" ? Message.Snapped({ checked: event.checked }) : event._tag === "RequestedPick" ? Message.Picked({ value: event.value }) : undefined),
			}),
			h.p.attrs({ role: "status", ...sx(styles.said) }).children(model.said),
		),
})

export const example = {
	title: "Framed, with a disabled menu",
	description: "`framed` draws the bar on a surface of its own. A menu with `disabled` stays in the bar and is skipped by the keys.",
	order: 1,
}
