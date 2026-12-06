import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { FormField, Input, Select } from "../../../../src/FormControls.ts"
import { fieldId, make } from "../../../../src/forms/Form.ts"
import { ErrorSummary, FormActions } from "../../../../src/forms/FormLayout.ts"
import { Button } from "../../../../src/Button.ts"
import { sx } from "../../../../src/Sx.ts"
import { font, space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail, longTitle } from "../_shared/worst-data.ts"

// Submitted once with the worst values: a name far past its limit, an address with nowhere to
// break, a right-to-left name, an empty choice under a long German label, and the server's error
// about the whole form.

const Profile = make(
	Schema.Struct({
		name: Schema.Trim.check(
			Schema.isNonEmpty({ message: "Name the workspace" }),
			Schema.isMaxLength(48, { message: "Keep the name to 48 characters" }),
		).annotate({ title: "Workspace name" }),
		owner: Schema.Trim.check(Schema.isNonEmpty({ message: "Enter the owner's name" })).annotate({ title: "Owner" }),
		email: Schema.String.check(
			Schema.isPattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/u, { message: "Enter an email address, like finance@northwind.example" }),
		).annotate({ title: "Billing email" }),
		reference: Schema.String.check(Schema.isMaxLength(20, { message: "Keep the reference to 20 characters" })).annotate({ title: "Purchase order" }),
		notify: Schema.Literals(["all", "mentions", "none"]).annotate({ title: germanLabel, message: `Choose your ${germanLabel}` }),
	}),
)

const Field = Schema.Literals(["name", "owner", "email", "reference", "notify"])
type Field = typeof Field.Type

const Message = UiSchema.TaggedEnum({
	UpdatedField: { name: Field, value: Schema.String },
	BlurredField: { name: Field },
	Submitted: {},
})

const FORM = "worst"

const start = Profile.reject(
	Profile.submit(Profile.init({
		name: longTitle,
		owner: "ليلى عبد الرحمن الهاشمي",
		email: `${longEmail}@`,
		reference: "PO-2026-000000000000000000004417-AMENDED",
		notify: "",
	})),
	{ "": "The workspace couldn't be saved: the billing service didn't answer within 30 seconds. Nothing was charged. Try again in a few minutes." },
)

const styles = stylex.create({
	form: { display: "grid", gap: space.xl, inlineSize: "min(100%, 30rem)", containerType: "inline-size" },
	title: { margin: 0, fontSize: font.lg, fontWeight: 600 },
})

export const FormWorstCase = Html.component({
	name: "FormWorstCase",
	model: Schema.Struct({ form: Profile.State }),
	message: Message,
}).make({
	init: () => ({ form: start }),
	update: {
		UpdatedField: ($, { name, value }) => $.evolve({ form: (form) => Profile.change(form, name, value) }),
		BlurredField: ($, { name }) => $.evolve({ form: (form) => Profile.blur(form, name) }),
		Submitted: ($) => $.evolve({ form: (form) => Profile.submit(form) }),
	},
	view: (h, model) => {
		const checked = Profile.validate(model.form)
		const values = model.form.values
		const text = (name: Exclude<Field, "notify">, label: string, extra: { readonly hint?: string; readonly hintOver?: boolean } = {}) => {
			const field = checked.field(name)
			return FormField(h, {
				id: fieldId(FORM, name),
				label,
				required: field.required,
				...extra,
				...(field.error === undefined ? {} : { error: field.error }),
			}, (attrs) =>
				Input(h, { invalid: field.error !== undefined })
					.attrs(attrs)
					.value(values[name])
					.on("input", ({ value }) => Message.UpdatedField({ name, value }))
					.on("blur", Message.BlurredField({ name })))
		}
		const notify = checked.field("notify")
		return h.form
			.attrs({ id: FORM, novalidate: "", "aria-labelledby": `${FORM}-title`, ...sx(styles.form) })
			.on("submit", Message.Submitted())
			.children(
				h.h3.attrs({ id: `${FORM}-title`, ...sx(styles.title) }).children("Workspace profile"),
				ErrorSummary(h, { form: FORM, errors: checked.errors, submits: model.form.submits, ...(checked.formError === undefined ? {} : { formError: checked.formError }) }),
				text("name", "Workspace name", { hint: `${values.name.length}/48`, hintOver: values.name.length > 48 }),
				text("owner", "Owner"),
				text("email", "Billing email"),
				text("reference", "Purchase order"),
				FormField(h, {
					id: fieldId(FORM, "notify"),
					label: germanLabel,
					required: notify.required,
					...(notify.error === undefined ? {} : { error: notify.error }),
				}, (attrs) =>
					Select(h, { invalid: notify.error !== undefined })
						.attrs(attrs)
						.value(values.notify)
						.on("change", ({ value }) => Message.UpdatedField({ name: "notify", value }))
						.children(
							h.option.attrs({ value: "" }).children("Choose…"),
							h.option.attrs({ value: "all" }).children("Every update"),
							h.option.attrs({ value: "mentions" }).children("Only mentions"),
							h.option.attrs({ value: "none" }).children("Nothing"),
						)),
				FormActions(h, [Button(h, { tone: "primary", type: "submit" }).children("Save workspace")]),
			)
	},
})

export const example = { title: "Worst case" }
