import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { sx } from "../../../../src/Sx.ts"
import { ToggleGroup } from "../../../../src/ToggleGroup.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { display: "grid", gap: space.sm, justifyItems: "start", maxInlineSize: "100%" },
	label: { fontSize: font.sm, fontWeight: 500, color: color.fg },
	note: { margin: 0, fontSize: font.sm, color: color.muted },
})

const channels = [
	{ value: "organic", label: "Organic search" },
	{ value: "paid", label: "Paid" },
	{ value: "email", label: "Email" },
	{ value: "referral", label: "Referral" },
	{ value: "social", label: "Social", disabled: true },
]

const Message = UiSchema.TaggedEnum({ ChangedChannels: { channels: Schema.Array(Schema.String) } })

// which channels a traffic report shows: several at once, and Social isn't connected yet
export const ReportChannels = Html.component({
	name: "ReportChannels",
	model: Schema.Struct({ channels: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ channels: ["organic", "paid", "email"] }),
	update: { ChangedChannels: ($, { channels: next }) => $.evolve({ channels: next }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			h.span.attrs({ "aria-hidden": "true", ...sx(styles.label) }).children("Channels"),
			ToggleGroup(h, {
				label: "Channels",
				multiple: true,
				value: model.channels,
				items: channels,
				onChange: (next) => Message.ChangedChannels({ channels: next }),
			}),
			h.p.attrs(sx(styles.note)).children(model.channels.length === 0 ? "Pick a channel to see its traffic." : `Showing ${new Intl.ListFormat("en", { type: "conjunction" }).format(model.channels.map((c) => channels.find((x) => x.value === c)?.label ?? c))}.`),
		),
})

export const example = {
	title: "Labels, several on",
	description: "Without icons each button shows its label. A disabled one stays in place but can't be pressed.",
	order: 1,
}
