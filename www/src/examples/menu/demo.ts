import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Menu, type MenuEntry } from "../../../../src/Menu.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { only } from "../../../../src/Emit.ts"

const styles = stylex.create({
	stack: { display: "grid", justifyItems: "center", gap: space.lg },
	status: { margin: 0, fontSize: font.sm, color: color.muted },
})

const Message = UiSchema.TaggedEnum({
	Picked: { value: Schema.String },
	Toggled: { value: Schema.String, checked: Schema.Boolean },
})

export const IssueActions = Html.component({
	name: "IssueActions",
	model: Schema.Struct({ last: Schema.String, pinned: Schema.Boolean, subscribed: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ last: "", pinned: true, subscribed: false }),
	update: {
		Picked: ($, { value }) => $.evolve({ last: value }),
		Toggled: ($, { value, checked }) =>
			value === "pinned" ? $.evolve({ last: "", pinned: checked }) : value === "subscribed" ? $.evolve({ last: "", subscribed: checked }) : $.model,
	},
	view: (h, { last, pinned, subscribed }) => {
		const entries: ReadonlyArray<MenuEntry> = [
			{ _tag: "Item", value: "rename", label: "Rename", shortcut: "r" },
			{ _tag: "Item", value: "duplicate", label: "Duplicate", shortcut: "mod+d" },
			{ _tag: "Item", value: "copy-link", label: "Copy link", shortcut: "mod+shift+c" },
			{
				_tag: "Submenu",
				value: "move",
				label: "Move to",
				entries: [
					{ _tag: "Label", label: "Projects" },
					{ _tag: "Item", value: "move:billing", label: "Billing" },
					{ _tag: "Item", value: "move:onboarding", label: "Onboarding" },
					{ _tag: "Item", value: "move:mobile", label: "Mobile app" },
				],
			},
			{ _tag: "Separator" },
			{ _tag: "Checkbox", value: "pinned", label: "Pinned", checked: pinned },
			{ _tag: "Checkbox", value: "subscribed", label: "Subscribed", checked: subscribed },
			{ _tag: "Item", value: "archive", label: "Archive", disabled: true },
			{ _tag: "Separator" },
			{ _tag: "Item", value: "delete", label: "Delete", tone: "danger", shortcut: "mod+backspace" },
		]
		return h.div.attrs(sx(styles.stack)).children(
			Menu(h, {
				props: { label: "Issue actions", entries },
				onEmit: only({
					RequestedPick: ({ value }) => Message.Picked({ value }),
					RequestedToggle: ({ value, checked }) => Message.Toggled({ value, checked }),
				}),
			}),
			h.p.attrs({ role: "status", ...sx(styles.status) }).children(
				last === "" ? `${pinned ? "Pinned" : "Not pinned"}, ${subscribed ? "subscribed" : "not subscribed"}.` : `Picked “${last}”.`,
			),
		)
	},
})

export const example = { title: "Issue actions" }
