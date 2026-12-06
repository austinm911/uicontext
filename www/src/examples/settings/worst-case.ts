import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { FormField, Input, Textarea } from "../../../../src/FormControls.ts"
import { SettingsBody, SettingsSaveBar, SettingsSection } from "../../../../src/Settings.ts"
import { ShowText } from "../../../../src/ShowText.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail, longUrl } from "../_shared/worst-data.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 360px)", blockSize: 560, display: "flex", flexDirection: "column", overflow: "hidden", borderRadius: corner.card, borderWidth: 1, borderStyle: "solid", borderColor: color.line },
	form: { display: "contents" },
})

const Fields = Schema.Struct({ name: Schema.String, email: Schema.String, about: Schema.String })
type Fields = typeof Fields.Type

const saved: Fields = {
	name: "Northwind Industries Holdings (Asia-Pacific) Pte. Ltd. — Procurement and Vendor Management",
	email: longEmail,
	about: `🚚 Freight scheduling for 1,284 regional carriers. 区域承运商的货运调度。 جدولة الشحن. Docs: ${longUrl}`,
}

const Message = UiSchema.TaggedEnum({
	Edited: { field: Schema.Literals(["name", "email", "about"]), value: Schema.String },
	Saved: {},
	Discarded: {},
})

const changes = (a: Fields, b: Fields) => (["name", "email", "about"] as const).filter((k) => a[k] !== b[k]).length

// a narrow column: a long German title, a section title that wraps, values with nowhere to break,
// emoji, Chinese and Arabic, and a save that's refused with a long reason
export const SettingsWorstCase = Html.component({
	name: "SettingsWorstCase",
	model: Schema.Struct({ draft: Fields, state: Schema.Literals(["clean", "dirty", "failed"]) }),
	message: Message,
}).make({
	init: () => ({ draft: saved, state: "clean" as const }),
	update: {
		Edited: ($, { field, value }) => {
			const draft = { ...$.model.draft, [field]: value }
			return $.evolve({ draft, state: changes(draft, saved) === 0 ? "clean" : "dirty" })
		},
		Saved: ($) => $.evolve({ state: "failed" }),
		Discarded: ($) => $.evolve({ draft: saved, state: "clean" }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			h.form.attrs({ "aria-label": germanLabel, ...sx(styles.form) }).on("submit", Message.Saved()).children(
				SettingsBody(h, {
					title: germanLabel,
					lead: "Edit a field, then save: this workspace refuses every save, with a reason long enough to wrap.",
					children: [
						SettingsSection(h, {
							title: "Profile of the workspace as customers and carriers see it",
							description: `Shown on invoices, emails and ${longUrl}`,
							aside: [Button(h, { size: "sm", emphasis: "outline" }).attr("type", "button").children("Preview")],
							card: "padded",
							children: [
								FormField(h, { id: "worst-name", label: "Name" }, (attrs) =>
									Input(h).attrs({ ...attrs, required: "" }).value(model.draft.name).on("input", ({ value }) => Message.Edited({ field: "name", value }))),
								FormField(h, { id: "worst-email", label: "Billing email" }, (attrs) =>
									Input(h).attrs({ ...attrs, type: "email" }).value(model.draft.email).on("input", ({ value }) => Message.Edited({ field: "email", value }))),
								FormField(h, { id: "worst-about", label: "About" }, (attrs) =>
									Textarea(h).attrs({ ...attrs, rows: "3", dir: "auto" }).value(model.draft.about).onMount(ShowText({ value: model.draft.about })).on("input", ({ value }) => Message.Edited({ field: "about", value }))),
							],
						}),
						SettingsSection(h, { title: "X", card: "padded", children: ["0"] }),
						SettingsSaveBar(h, {
							state: model.state,
							changes: changes(model.draft, saved),
							error: `Your changes weren’t saved: ${longEmail} is already the billing email of another workspace in Northwind Industries Holdings. Choose another address or ask an owner to move it.`,
							onSave: Message.Saved(),
							onDiscard: Message.Discarded(),
						}),
					],
				}),
			),
		),
})

export const example = { title: "Worst case", uses: "input", stage: "fill" }
