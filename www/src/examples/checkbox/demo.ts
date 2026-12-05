import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Checkbox } from "../../../../src/Checkbox.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.xxs },
	children: { display: "grid", gap: space.xxs, paddingInlineStart: space.xxl },
})

const channels = [
	{ value: "email", label: "Email" },
	{ value: "push", label: "Push notifications" },
	{ value: "sms", label: "Text messages" },
] as const

const Message = UiSchema.TaggedEnum({
	ToggledAll: { checked: Schema.Boolean },
	ToggledChannel: { value: Schema.String, checked: Schema.Boolean },
})

export const NotificationChannels = Html.component({
	name: "NotificationChannels",
	model: Schema.Struct({ channels: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ channels: ["email"] }),
	update: {
		ToggledAll: ($, { checked }) => $.evolve({ channels: checked ? channels.map((c) => c.value) : [] }),
		ToggledChannel: ($, { value, checked }) =>
			$.evolve({ channels: (list) => (checked ? [...list.filter((v) => v !== value), value] : list.filter((v) => v !== value)) }),
	},
	view: (h, model) => {
		const all = model.channels.length === channels.length
		return h.div.attrs(sx(styles.stack)).children(
			// the parent shows a dash while only some channels are on
			Checkbox(h, {
				key: "all",
				checked: all,
				indeterminate: model.channels.length > 0 && !all,
				label: "Notify me everywhere",
				onToggle: (checked) => Message.ToggledAll({ checked }),
			}),
			h.div.attrs(sx(styles.children)).children(
				channels.map((channel) =>
					Checkbox(h, {
						key: channel.value,
						checked: model.channels.includes(channel.value),
						label: channel.label,
						onToggle: (checked) => Message.ToggledChannel({ value: channel.value, checked }),
					}),
				),
			),
		)
	},
})

export const example = { title: "A parent and its children" }
