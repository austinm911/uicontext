import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { button, Field, field } from "../../../../src/Controls.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({
	form: { display: "grid", gap: 12, inlineSize: "min(100%, 20rem)" },
	row: { display: "flex", flexWrap: "wrap", gap: 8 },
})

// native elements wearing the kit's styles: a quick form with no components behind it
export const QuickForm = <M>(h: Html.H<M>) =>
	h.form.attrs({ novalidate: "", ...sx(styles.form) }).children(
		Field(h, { label: "Webhook URL", children: [h.input.attrs({ type: "url", placeholder: "https://", ...sx(field.input) })] }),
		Field(h, {
			label: "Retry",
			children: [
				h.select.attrs(sx(field.input)).children(
					h.option.attr("value", "3").children("Three times"),
					h.option.attr("value", "0").children("Never"),
				),
			],
		}),
		Field(h, { label: "Signing secret", children: [h.input.attrs({ readonly: "", value: "whsec_••••••••3f9a", ...sx(field.input) })] }),
		h.div.attrs(sx(styles.row)).children(
			h.button.attrs({ type: "submit", ...sx(button.base, button.primary) }).children("Save webhook"),
			h.button.attrs({ type: "button", ...sx(button.base, button.secondary) }).children("Send a test"),
			h.button.attrs({ type: "button", disabled: "", ...sx(button.base, button.ghost) }).children("Delete"),
		),
	)

export const example = { title: "A form from native elements" }
