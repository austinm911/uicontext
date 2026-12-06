import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { FormField, Input } from "../../../../src/FormControls.ts"
import { inAddons, InputAddons } from "../../../../src/InputAddons.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longEmail, longUrl } from "../_shared/worst-case.ts"

const styles = stylex.create({ form: { display: "grid", gap: space.xl, inlineSize: "min(100%, 26rem)" } })

const Message = UiSchema.TaggedEnum({
	Changed: { key: Schema.String, value: Schema.String },
	Cleared: { key: Schema.String },
	Copied: {},
})

const start: Record<string, string> = {
	slug: "q3-launch-northwind-industries-holdings-customer-escalations",
	link: longUrl,
	price: "1284000000.50",
	rtl: "مستودع الرياض الرئيسي",
	email: longEmail,
}

// a long fixed start and a slug with no spaces, a link with two buttons, a huge price between two units, Arabic, an error
export const InputGroupWorstCase = Html.component({
	name: "InputGroupWorstCase",
	model: Schema.Struct({ values: Schema.Record(Schema.String, Schema.String) }),
	message: Message,
}).make({
	init: () => ({ values: start }),
	update: {
		Changed: ($, { key, value }) => $.evolve({ values: { ...$.model.values, [key]: value } }),
		Cleared: ($, { key }) => $.evolve({ values: { ...$.model.values, [key]: "" } }),
		Copied: ($) => $.model,
	},
	view: (h, { values }) =>
		h.div.attrs(sx(styles.form)).children(
			FormField(h, { id: "worst-slug", label: "Workspace URL" }, (field) =>
				InputAddons(
					h,
					{ dir: "ltr", start: [{ text: "https://northwind-industries-holdings.example.com/" }] },
					Input(h, { style: inAddons }).attrs({ ...field, spellcheck: "false" }).value(values.slug ?? "").on("input", ({ value }) => Message.Changed({ key: "slug", value })),
				)),
			FormField(h, { id: "worst-link", label: "Share link" }, (field) =>
				InputAddons(
					h,
					{ dir: "ltr", start: [{ text: "🔗" }], end: [{ button: { label: "Copy", onPress: Message.Copied() } }, { button: { label: "Clear", onPress: Message.Cleared({ key: "link" }) } }] },
					Input(h, { style: inAddons }).attrs({ ...field, readonly: "" }).value(values.link ?? ""),
				)),
			FormField(h, { id: "worst-price", label: "Price in Swiss francs, per seat per year" }, (field) =>
				InputAddons(
					h,
					{ start: [{ text: "CHF" }], end: [{ text: "per seat / year" }] },
					Input(h, { style: inAddons }).attrs({ ...field, inputmode: "decimal" }).value(values.price ?? "").on("input", ({ value }) => Message.Changed({ key: "price", value })),
				)),
			FormField(h, { id: "worst-rtl", label: "اسم المستودع" }, (field) =>
				InputAddons(
					h,
					{ end: [{ text: "ر.س" }, { kbd: "mod+k" }] },
					Input(h, { style: inAddons }).attrs({ ...field, dir: "rtl" }).value(values.rtl ?? "").on("input", ({ value }) => Message.Changed({ key: "rtl", value })),
				)),
			FormField(h, { id: "worst-email", label: "Billing email", error: "Use an address on your own domain." }, (field) =>
				InputAddons(
					h,
					{ dir: "ltr", start: [{ text: "@" }] },
					Input(h, { style: inAddons }).attrs({ ...field, type: "email" }).value(values.email ?? "").on("input", ({ value }) => Message.Changed({ key: "email", value })),
				)),
		),
})

export const example = { title: "Worst case" }
