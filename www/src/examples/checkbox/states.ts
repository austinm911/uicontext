import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Checkbox } from "../../../../src/Checkbox.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", columnGap: space.xxl, rowGap: space.md },
})

const Message = UiSchema.TaggedEnum({ ToggledSso: { checked: Schema.Boolean } })

export const SecuritySettings = Html.component({
	name: "SecuritySettings",
	model: Schema.Struct({ sso: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ sso: true }),
	update: { ToggledSso: ($, { checked }) => $.evolve({ sso: checked }) },
	view: (h, { sso }) => {
		const toggled = (checked: boolean) => Message.ToggledSso({ checked })
		return h.div.attrs(sx(styles.row)).children(
			Checkbox(h, { key: "sso", checked: sso, label: "Require single sign-on", onToggle: toggled }),
			// an owner set it: members can read and focus it, but not change it
			Checkbox(h, { key: "two-factor", checked: true, readOnly: true, label: "Two-factor sign-in", onToggle: toggled }),
			// the plan doesn't include it
			Checkbox(h, { key: "audit", checked: false, disabled: true, label: "Export audit log", onToggle: toggled }),
		)
	},
})

export const example = {
	title: "Read-only and disabled",
	description: "Read-only stays in the Tab order and is announced as read-only, for a setting someone else controls. Disabled leaves the Tab order.",
	order: 2,
}
