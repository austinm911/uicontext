import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { buttonStyle } from "../../../../src/Button.ts"
import { type Placement, Popover, PopoverTrigger } from "../../../../src/Popover.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", justifyContent: "center", gap: space.md },
	note: { margin: 0, padding: space.md, maxInlineSize: 220, fontSize: font.sm, color: color.muted },
})

const placements: ReadonlyArray<Placement> = ["bottom-start", "bottom-end", "top-start", "right-start"]

const Message = UiSchema.TaggedEnum({ Toggled: { placement: Schema.String, open: Schema.Boolean } })

export const Placements = Html.component({
	name: "PopoverPlacements",
	model: Schema.Struct({ open: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ open: null }),
	update: {
		Toggled: ($, { placement, open }) =>
			$.evolve({ open: open ? placement : $.model.open === placement ? null : $.model.open }),
	},
	view: (h, { open }) =>
		h.div.attrs(sx(styles.row)).children(
			placements.map((placement) =>
				h.div.key(placement).children(
					PopoverTrigger(h, { target: `placement-${placement}`, style: buttonStyle() }).children(placement),
					Popover(h, {
						id: `placement-${placement}`,
						open: open === placement,
						placement,
						label: placement,
						onOpenChange: (next) => Message.Toggled({ placement, open: next }),
						children: [h.p.attrs(sx(styles.note)).children("Near a screen edge it flips to the side with room.")],
					}),
				)),
		),
})

export const example = {
	title: "Placements",
	description: "`placement` picks the side; when there's no room there, the popover flips to the other side.",
	order: 1,
}
