import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { StepPanel } from "../../../../src/kit/StepPanel.ts"
import { sx } from "../../../../src/Sx.ts"
import { catalog, formData } from "../_shared/automation.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 34rem)", containerType: "inline-size" } })

const Message = UiSchema.TaggedEnum({
	SetField: { field: Schema.String, value: Schema.String },
	ChoseAccount: { account: Schema.String },
	Tested: {},
	FinishedTest: {},
})

// Stands in for the server running the step with the samples.
const RunTest = Command.make("CreateContactDemo.RunTest", {}, () =>
	Effect.sleep("700 millis").pipe(Effect.as(Message.FinishedTest())))

const Model = Schema.Struct({
	fields: Schema.Record(Schema.String, Schema.String),
	account: Schema.String,
	test: Schema.Literals(["none", "running", "done"]),
	stale: Schema.Boolean,
})

export const CreateContact = Html.component({
	name: "CreateContact",
	model: Model,
	message: Message,
}).make({
	init: () => ({
		fields: { email: "{{form.work_email}}", name: "{{form.name}}", company: "{{form.company}}", stage: "lead", note: "Asked for a demo on {{form.submitted_at}}." },
		account: "sales",
		test: "none",
		stale: false,
	}),
	update: {
		SetField: ($, { field, value }) => $.evolve({ fields: (f) => ({ ...f, [field]: value }), stale: $.model.test === "done" }),
		ChoseAccount: ($, { account }) => $.evolve({ account }),
		Tested: ($) => $.evolve({ test: "running" }).run(RunTest.make()),
		FinishedTest: ($) => $.evolve({ test: "done", stale: false }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			StepPanel(h, {
				key: "contact",
				props: {
					id: "contact",
					agentId: "step:mapper-demo",
					title: "2. Create contact",
					app: { value: "crm", options: [] },
					event: { value: "create-contact", options: [] },
					catalog: { apps: catalog, for: "action" },
					account: {
						label: "Pipeline CRM account",
						value: model.account,
						options: [
							{ value: "sales", label: "Sales team · sales@northwind.example" },
							{ value: "support", label: "Support · help@northwind.example" },
						],
					},
					fields: [
						{ id: "email", label: "Email", kind: "text", type: "email", required: true, value: model.fields.email ?? "" },
						{ id: "name", label: "Full name", kind: "text", type: "text", value: model.fields.name ?? "" },
						{ id: "company", label: "Company", kind: "text", type: "text", value: model.fields.company ?? "" },
						{ id: "size", label: "Seats", kind: "text", type: "number", value: model.fields.size ?? "", placeholder: "Insert data or type a number" },
						{
							id: "stage", label: "Stage", kind: "select", mappable: true, value: model.fields.stage ?? "",
							options: [{ value: "lead", label: "Lead" }, { value: "qualified", label: "Qualified" }, { value: "customer", label: "Customer" }],
						},
						{ id: "note", label: "Note", kind: "long", value: model.fields.note ?? "" },
					],
					data: formData.slice(0, 1),
					test: {
						note: "Testing creates a real contact.",
						...(model.test === "running" ? { status: "running" as const } : model.test === "done" ? {
							status: "succeeded" as const,
							stale: model.stale,
							fields: [{ label: "Contact ID", value: "c_8124" }, { label: "Contact link", value: "https://crm.northwind.example/c/8124" }],
							output: JSON.stringify({ id: "c_8124", url: "https://crm.northwind.example/c/8124", owner: "Jonah Okafor" }, null, 2),
						} : {}),
					},
					can: ["test", "connect", "rename", "change"],
				},
				onEmit: {
					RequestedApp: () => undefined,
					RequestedEvent: () => undefined,
					RequestedAppEvent: () => undefined,
					RequestedAccount: ({ account }) => Message.ChoseAccount({ account }),
					RequestedConnect: () => undefined,
					RequestedOptions: () => undefined,
					RequestedField: ({ field, value }) => Message.SetField({ field, value }),
					RequestedSample: () => undefined,
					RequestedRename: () => undefined,
					RequestedTest: () => Message.Tested(),
					RequestedContinue: () => undefined,
				},
			}),
		),
})

export const example = {
	title: "Map data into fields",
	description: "Fields mix typed text with pills of data from earlier steps, each with its sample. Insert data at the caret, switch a list to a custom value, then test.",
}
