import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { FormField } from "../../../../src/FormControls.ts"
import { Switch } from "../../../../src/Switch.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail } from "../_shared/worst-case.ts"

// a narrow settings list: a German compound and an address with nowhere to break, a description
// that runs long, emoji, Chinese, Arabic, a one-letter label and a row with no description
const styles = stylex.create({
	list: {
		display: "flex",
		flexDirection: "column",
		inlineSize: "min(100%, 300px)",
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
	},
	row: {
		paddingInline: space.lg,
		paddingBlock: space.md,
		borderTopWidth: { default: 1, ":first-child": 0 },
		borderTopStyle: "solid",
		borderTopColor: color.line,
	},
})

const rows: ReadonlyArray<{ readonly key: string; readonly label: string; readonly description?: string }> = [
	{ key: "german", label: germanLabel, description: "Benachrichtigungen für alle 1,284 Arbeitsbereiche, auch archivierte, per E-Mail und in der App." },
	{ key: "email", label: `Forward to ${longEmail}` },
	{ key: "emoji", label: "🔕 Do not disturb", description: "Until 9:00 AM on January 1, 2099." },
	{ key: "cjk", label: "桌面通知", description: "新消息到达时显示通知。" },
	{ key: "rtl", label: "الوضع الداكن", description: "يتبع إعدادات النظام." },
	{ key: "one", label: "X" },
]

const Message = UiSchema.TaggedEnum({ Toggled: { key: Schema.String, checked: Schema.Boolean } })

export const SwitchWorstCase = Html.component({
	name: "SwitchWorstCase",
	model: Schema.Struct({ on: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ on: ["german", "cjk"] }),
	update: { Toggled: ($, { key, checked }) => $.evolve({ on: (on) => (checked ? [...on, key] : on.filter((k) => k !== key)) }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.list)).children(
			rows.map((row) =>
				h.div.key(row.key).attrs(sx(styles.row)).children(
					FormField(h, { id: `switch-worst-${row.key}`, label: row.label, ...(row.description === undefined ? {} : { description: row.description }), layout: "inline-end" }, (field) =>
						Switch(h, { key: row.key, checked: model.on.includes(row.key), field, onToggle: (checked) => Message.Toggled({ key: row.key, checked }) })),
				)),
		),
})

export const example = { title: "Worst case" }
