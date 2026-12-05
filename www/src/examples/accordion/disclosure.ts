import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Disclosure } from "../../../../src/Accordion.ts"
import { FormField, Input } from "../../../../src/FormControls.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ form: { display: "grid", gap: space.xl, inlineSize: "min(100%, 26rem)" }, more: { display: "grid", gap: space.xl } })

const Message = UiSchema.TaggedEnum({ ToggledAdvanced: { open: Schema.Boolean } })

// a webhook form: the URL is all most people need; the rest waits behind "Advanced options"
export const WebhookForm = Html.component({
	name: "WebhookForm",
	model: Schema.Struct({ advanced: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ advanced: false }),
	update: { ToggledAdvanced: ($, { open }) => $.evolve({ advanced: open }) },
	view: (h, { advanced }) =>
		h.div.attrs(sx(styles.form)).children(
			FormField(h, { id: "hook-url", label: "Endpoint URL" }, (field) => Input(h).attrs({ ...field, type: "url", placeholder: "https://example.com/hooks/issues" })),
			Disclosure(h, {
				title: "Advanced options",
				open: advanced,
				onOpenChange: (open) => Message.ToggledAdvanced({ open }),
				children: [
					h.div.attrs(sx(styles.more)).children(
						FormField(h, { id: "hook-secret", label: "Signing secret", description: "Sent as X-Signature so you can check each delivery came from us." }, (field) =>
							Input(h).attrs({ ...field, type: "password", autocomplete: "off" })),
						FormField(h, { id: "hook-retries", label: "Retries", description: "How many times to retry a failed delivery, an hour apart." }, (field) =>
							Input(h).attrs({ ...field, type: "number", min: "0", max: "10", value: "3" })),
					),
				],
			}),
		),
})

export const example = {
	title: "Disclosure",
	description: "One section behind a small button, for settings most people never change.",
	order: 2,
	uses: "input",
}
