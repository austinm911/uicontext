import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { FormField, Input } from "../../../../src/FormControls.ts"
import { ErrorSummary, FieldGrid, FormActions, FormBody, FormSection, SaveBar, fullRow } from "../../../../src/forms/FormLayout.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail, longUrl } from "../_shared/worst-data.ts"

// The frame strained: a section heading in German with nowhere to break, a long description, three
// fields to a row with long labels and values, an error summary of twelve fields, 1,284 unsaved
// changes and a save that failed with a long reason.

const FORM = "worst-layout"

const errors = [
	{ path: "legal", label: "Registered legal entity name (as it appears on tax documents)", message: "Enter the name exactly as registered, including any parenthetical registration number" },
	{ path: "email", label: "Billing email", message: "Enter an email address, like finance@northwind.example" },
	{ path: "url", label: "Website", message: "Use an address that starts with https://" },
	...Array.from({ length: 9 }, (_, i) => ({ path: `contact-${i}`, label: `Contact ${i + 1}`, message: "Enter a phone number or remove the contact" })),
]

const fields = [
	{ id: "legal", label: "Registered legal entity name (as it appears on tax documents)", value: "Northwind Industries Holdings Aktiengesellschaft & Co. KGaA (HRB 123456)", error: errors[0]!.message },
	{ id: "email", label: "Billing email", value: longEmail, error: errors[1]!.message },
	{ id: "url", label: "Website", value: longUrl, error: errors[2]!.message },
	{ id: "vat", label: "Umsatzsteuer-Identifikationsnummer", value: "DE999999999999999999" },
	{ id: "name-ar", label: "الاسم التجاري", value: "شركة نورثويند للشحن والخدمات اللوجستية" },
	{ id: "name-ja", label: "会社名", value: "株式会社ノースウィンド・フレイト・ホールディングス" },
] as const

const Message = UiSchema.TaggedEnum({ ClickedDiscard: {}, Submitted: {} })

const styles = stylex.create({ frame: { display: "grid", gap: space.xl, inlineSize: "100%" } })

export const FormLayoutWorstCase = Html.component({
	name: "FormLayoutWorstCase",
	model: Schema.Struct({ discarded: Schema.Boolean, submits: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ discarded: false, submits: 1 }),
	update: {
		ClickedDiscard: ($) => $.evolve({ discarded: true }),
		Submitted: ($) => $.evolve({ submits: (n) => n + 1 }),
	},
	view: (h, model) =>
		h.form
			.attrs({ id: FORM, novalidate: "", "aria-label": "Company details", ...sx(styles.frame) })
			.on("submit", Message.Submitted())
			.children(
				ErrorSummary(h, { form: FORM, errors, submits: model.submits }),
				FormBody(h, [
					FormSection(h, {
						title: germanLabel,
						description:
							"Who receives invoices, reminders and the yearly statement, and the legal details printed on each of them. Changes apply from the next billing period and can't be backdated.",
						children: [
							FieldGrid(h, fields.map((field) =>
								FormField(h, {
									id: `${FORM}-${field.id}`,
									label: field.label,
									required: true,
									...("error" in field ? { error: field.error } : {}),
								}, (attrs) => Input(h, { invalid: "error" in field }).attrs(attrs).value(field.value))), { columns: 3 }),
						],
					}),
					FormSection(h, {
						title: "C",
						children: [
							FieldGrid(h, [
								FormField(h, { id: `${FORM}-note`, label: "Note", optional: true, style: fullRow }, (attrs) => Input(h).attrs(attrs).value("")),
							]),
						],
					}),
				]),
				FormActions(h, [], "Saved changes are emailed to all 1,284 members of Northwind Industries Holdings, including guests and pending invitations."),
				SaveBar(h, {
					state: model.discarded ? "clean" : "failed",
					changes: 1284,
					error: "Your changes weren't saved: the billing service is down for maintenance until 02:00 UTC. Nothing was lost; try again after then.",
					onDiscard: Message.ClickedDiscard(),
				}),
			),
})

export const example = { title: "Worst case" }
