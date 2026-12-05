import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { FormField } from "../../../../src/FormControls.ts"
import { Switch } from "../../../../src/Switch.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	list: {
		display: "flex",
		flexDirection: "column",
		inlineSize: "min(100%, 30rem)",
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
	},
	row: {
		paddingInline: space.xl,
		paddingBlock: space.lg,
		borderTopWidth: { default: 1, ":first-child": 0 },
		borderTopStyle: "solid",
		borderTopColor: color.line,
	},
})

const Setting = Schema.Literals(["digest", "mentions", "sounds"])
type Setting = typeof Setting.Type

const rows: ReadonlyArray<{ readonly setting: Setting; readonly label: string; readonly description: string }> = [
	{ setting: "digest", label: "Weekly digest", description: "A summary of your team's activity every Monday." },
	{ setting: "mentions", label: "Mentions", description: "Tell me when someone mentions me in a comment." },
	{ setting: "sounds", label: "Sounds", description: "Play a sound when a notification arrives." },
]

const Message = UiSchema.TaggedEnum({ ToggledSetting: { setting: Setting, checked: Schema.Boolean } })

export const NotificationSettings = Html.component({
	name: "NotificationSettings",
	model: Schema.Struct({ digest: Schema.Boolean, mentions: Schema.Boolean, sounds: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ digest: true, mentions: true, sounds: false }),
	update: { ToggledSetting: ($, { setting, checked }) => ({ ...$.model, [setting]: checked }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.list)).children(
			rows.map((row) =>
				h.div.key(row.setting).attrs(sx(styles.row)).children(
					// a settings row: the label and description on the left, the switch on the right
					FormField(h, { id: `settings-${row.setting}`, label: row.label, description: row.description, layout: "inline-end" }, (field) =>
						Switch(h, { key: row.setting, checked: model[row.setting], field, onToggle: (checked) => Message.ToggledSetting({ setting: row.setting, checked }) })),
				)),
		),
})

export const example = { title: "Settings" }
