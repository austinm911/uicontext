import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { type MapperData, StepPanel } from "../../../../src/StepPanel.ts"
import { sx } from "../../../../src/Sx.ts"
import { catalog } from "../_shared/automation.ts"
import { germanLabel, longEmail, longTitle, longUrl } from "../_shared/worst-data.ts"
import { only } from "../../../../src/Emit.ts"

export const example = {
	title: "Worst case",
	description: "A long step name and account, an address with nowhere to break, Japanese and Arabic samples, a field of many pills, a list that couldn’t load, and a failed test with long output.",
}

const data: ReadonlyArray<MapperData> = [
	{
		step: "form", label: `1. ${longTitle}`, app: "Forms",
		fields: [
			{ path: "name", label: "Full name", type: "text", sample: "Aleksandra Wiśniewska-Kowalczyk" },
			{ path: "work_email", label: "Work email of the person who filled in the form", type: "email", sample: longEmail },
			{ path: "company", label: "会社名", type: "text", sample: "王秀英有限公司" },
			{ path: "city", label: "المدينة", type: "text", sample: "الرياض" },
			{ path: "seats", label: "Seats", type: "number", sample: "1284567" },
			{ path: "link", label: "Link", type: "url", sample: longUrl },
			{ path: "empty", label: "J", type: "text" },
			...Array.from({ length: 40 }, (_, i) => ({ path: `answer_${i + 1}`, label: `Answer ${i + 1}`, type: "text" as const, sample: "Yes" })),
		],
	},
]

const Message = UiSchema.TaggedEnum({ UpdatedField: { field: Schema.String, value: Schema.String }, PickedAccount: { account: Schema.String } })

const styles = stylex.create({ frame: { inlineSize: "min(100%, 34rem)", containerType: "inline-size" } })

export const StepPanelWorstCase = Html.component({
	name: "StepPanelWorstCase",
	model: Schema.Struct({ fields: Schema.Record(Schema.String, Schema.String), account: Schema.String }),
	message: Message,
}).make({
	init: () => ({
		fields: {
			email: "{{form.work_email}}",
			name: "{{form.name}} {{form.company}} {{form.city}} {{form.empty}} {{form.answer_1}} {{form.answer_2}} {{form.answer_3}}",
			seats: "{{form.name}}",
			note: `${longUrl} ${longTitle} 📎`,
			stage: "",
		},
		account: "long",
	}),
	update: {
		UpdatedField: ($, { field, value }) => $.evolve({ fields: (f) => ({ ...f, [field]: value }) }),
		PickedAccount: ($, { account }) => $.evolve({ account }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			StepPanel(h, {
				key: "worst",
				props: {
					id: "worst",
					agentId: "step:worst",
					title: "2. Create a contact in Northwind Industries Holdings customer escalations and notify the account owner",
					app: { value: "crm", options: [] },
					event: { value: "create-contact", options: [] },
					catalog: { apps: catalog, for: "action" },
					account: {
						label: "Pipeline CRM account",
						value: model.account,
						options: [
							{ value: "long", label: `Northwind Industries Holdings · ${longEmail}` },
							{ value: "ja", label: "営業チーム · sales@example.com" },
						],
						reconnect: `${longTitle}, so sign in again to keep this step running.`,
					},
					fields: [
						{ id: "email", label: "Email", kind: "text", type: "email", required: true, value: model.fields.email ?? "", error: "Not a valid email" },
						{ id: "name", label: "Full name as it appears on the customer’s legal documents", kind: "text", type: "text", value: model.fields.name ?? "", hint: longTitle },
						{ id: "seats", label: "Seats", kind: "text", type: "number", value: model.fields.seats ?? "" },
						{ id: "stage", label: germanLabel, kind: "select", mappable: true, value: model.fields.stage ?? "", optionsStatus: "error" },
						{ id: "note", label: "Note", kind: "long", value: model.fields.note ?? "" },
					],
					data,
					test: {
						note: "Testing creates a real contact and uses 1 task.",
						status: "failed",
						error: `${longTitle}. The app answered 422 Unprocessable Entity.`,
						output: JSON.stringify({ error: { code: "invalid_email", message: longTitle, field: "email", value: longEmail, docs: longUrl } }, null, 2),
					},
					can: ["test", "connect", "rename", "change"],
				},
				onEmit: only({
					RequestedAccount: ({ account }) => Message.PickedAccount({ account }),
					RequestedField: ({ field, value }) => Message.UpdatedField({ field, value }),
				}),
			}),
		),
})
