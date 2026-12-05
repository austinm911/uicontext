import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { FormField, Input, Textarea } from "../../../../src/FormControls.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	form: { display: "grid", gap: space.xl, inlineSize: "min(100%, 22rem)" },
})

export const LockedFields = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.form)).children(
		// read-only: still focusable and copyable, and sent with the form
		FormField(h, { id: "workspace-url", label: "Workspace URL", description: "Only an owner can change it." }, (attrs) =>
			Input(h).attrs({ ...attrs, readonly: "" }).value("northpeak.app/acme-studio")),
		// disabled: skipped by Tab and left out of the form
		FormField(h, { id: "billing-note", label: "Billing note" }, (attrs) =>
			Textarea(h).attrs({ ...attrs, rows: "2", disabled: "" }).value("Invoices go to finance@acme-studio.example.")),
	)

export const example = {
	title: "Read-only and disabled",
	description: "Read-only for a value people may copy but not change; disabled for one that doesn't apply right now.",
	order: 3,
}
