import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Accordion } from "../../../../src/Accordion.ts"
import { Checkbox } from "../../../../src/Checkbox.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 30rem)" }, list: { display: "grid", gap: space.md } })

const groups = [
	{ value: "issues", title: "Issues", events: ["Assigned to me", "Mentioned", "Status changed", "Due tomorrow"] },
	{ value: "docs", title: "Docs", events: ["Comment on my doc", "Shared with me", "Edited after I left"] },
	{ value: "billing", title: "Billing", events: [], disabled: true, note: "Owners only" },
]

const Message = UiSchema.TaggedEnum({
	ToggledGroups: { open: Schema.Array(Schema.String) },
	ToggledEvent: { event: Schema.String, on: Schema.Boolean },
})

// settings in groups: open several to compare them; Billing is locked for this member
export const NotificationGroups = Html.component({
	name: "NotificationGroups",
	model: Schema.Struct({ open: Schema.Array(Schema.String), on: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ open: ["issues", "docs"], on: ["Assigned to me", "Mentioned", "Status changed", "Comment on my doc"] }),
	update: {
		ToggledGroups: ($, { open }) => $.evolve({ open }),
		ToggledEvent: ($, { event, on }) => $.evolve({ on: (list) => (on ? [...list, event] : list.filter((e) => e !== event)) }),
	},
	view: (h, { open, on }) =>
		h.div.attrs(sx(styles.wrap)).children(
			Accordion(h, {
				items: groups.map((g) => ({ ...g, meta: g.note ?? `${g.events.filter((e) => on.includes(e)).length} of ${g.events.length}` })),
				open,
				multiple: true,
				boxed: true,
				onOpenChange: (next) => Message.ToggledGroups({ open: next }),
				panel: (group) =>
					h.div.attrs(sx(styles.list)).children(
						group.events.map((event) =>
							Checkbox(h, { key: event, checked: on.includes(event), label: event, onToggle: (checked) => Message.ToggledEvent({ event, on: checked }) })),
					),
			}),
		),
})

export const example = {
	title: "Several open, boxed",
	description: "`multiple` keeps every group you open. A disabled heading stays visible but won't open.",
	order: 1,
	uses: "checkbox",
}
