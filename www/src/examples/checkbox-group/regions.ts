import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { CheckboxGroup } from "../../../../src/CheckboxGroup.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	form: { display: "grid", gap: space.lg, inlineSize: "min(100%, 34rem)" },
	submit: { justifySelf: "start" },
})

const Message = UiSchema.TaggedEnum({ Changed: { regions: Schema.Array(Schema.String) }, Submitted: {} })

const regions = ["us-east-1", "us-west-2", "ca-central-1", "eu-west-1", "eu-central-1", "eu-north-1", "ap-southeast-1", "ap-northeast-1"].map((value) => ({ value, label: value }))

// where a webhook fires: at least one region, at most three, in two columns once there's room
export const WebhookRegions = Html.component({
	name: "WebhookRegions",
	model: Schema.Struct({ regions: Schema.Array(Schema.String), tried: Schema.Boolean, saved: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ regions: [], tried: false, saved: false }),
	update: {
		Changed: ($, { regions }) => $.evolve({ regions, saved: false }),
		Submitted: ($) => $.evolve({ tried: true, saved: $.model.regions.length > 0 }),
	},
	view: (h, model) =>
		h.form.attrs(sx(styles.form)).on("submit", Message.Submitted(), { preventDefault: true }).children(
			CheckboxGroup(h, {
				id: "regions",
				legend: "Fire in these regions",
				description: "Events from other regions are dropped.",
				options: regions,
				value: model.regions,
				min: 1,
				max: 3,
				showErrors: model.tried,
				columns: true,
				onChange: (next) => Message.Changed({ regions: next }),
			}),
			Button(h, { type: "submit", tone: "primary", style: styles.submit }).children(model.saved ? "Saved" : "Save regions"),
		),
})

export const example = {
	title: "At least one, at most three",
	description: "`min` shows its error once `showErrors` is set, after a try. At `max`, the rest turn off until one is cleared.",
	order: 1,
	uses: "button-family",
}
