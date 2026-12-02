import type { MapperData, MapperOperator } from "../../../../src/kit/Mapper.ts"
import type { StepPickerApp } from "../../../../src/kit/StepPicker.ts"

// A small automation catalog and the data a lead-intake workflow's first step returns, shared by
// the step picker, step configurator and canvas examples.

export const catalog: ReadonlyArray<StepPickerApp> = [
	{ id: "filter", name: "Filter", category: "Built-in tools", builtIn: true, picture: { emoji: "⏚" }, description: "Only continue when conditions are true.",
		events: [{ id: "only-if", label: "Only continue if…", kind: "action", description: "Stops the run unless the conditions hold." }] },
	{ id: "paths", name: "Paths", category: "Built-in tools", builtIn: true, picture: { emoji: "⑂" }, description: "Split into paths with their own rules.",
		events: [{ id: "split", label: "Split into paths", kind: "action" }] },
	{ id: "delay", name: "Delay", category: "Built-in tools", builtIn: true, picture: { emoji: "⏱" }, description: "Wait before the next step.",
		events: [{ id: "for", label: "Delay for", kind: "action" }, { id: "until", label: "Delay until", kind: "action" }] },
	{ id: "formatter", name: "Formatter", category: "Built-in tools", builtIn: true, picture: { emoji: "Aa" }, description: "Change text, numbers and dates.",
		events: [{ id: "text", label: "Format text", kind: "action" }, { id: "date", label: "Format date", kind: "action" }] },
	{ id: "schedule", name: "Schedule", category: "Built-in tools", builtIn: true, picture: { emoji: "◷" }, description: "Start on a schedule.",
		events: [{ id: "weekly", label: "Every week", kind: "trigger" }, { id: "daily", label: "Every day", kind: "trigger" }] },
	{ id: "forms", name: "Forms", category: "Forms and surveys", picture: { emoji: "▤" }, description: "Responses to your forms.",
		events: [{ id: "new-response", label: "New form response", kind: "trigger", description: "Starts when someone submits the form." }] },
	{ id: "crm", name: "Pipeline CRM", category: "Sales and CRM", picture: { emoji: "◆" }, description: "Contacts, companies and deals.",
		events: [
			{ id: "new-deal", label: "New deal", kind: "trigger" },
			{ id: "create-contact", label: "Create contact", kind: "action", description: "Adds a contact. Duplicates merge by email." },
			{ id: "update-contact", label: "Update contact", kind: "action" },
			{ id: "find-contact", label: "Find contact", kind: "search", description: "Looks a contact up by email." },
		] },
	{ id: "chat", name: "Team Chat", category: "Communication", picture: { emoji: "#" }, description: "Channels and direct messages.",
		events: [
			{ id: "new-message", label: "New message in channel", kind: "trigger" },
			{ id: "send-channel", label: "Send channel message", kind: "action" },
			{ id: "send-direct", label: "Send direct message", kind: "action" },
		] },
	{ id: "mail", name: "Mail", category: "Communication", picture: { emoji: "✉" }, description: "Send and receive email.",
		events: [{ id: "send-email", label: "Send email", kind: "action" }, { id: "new-email", label: "New email", kind: "trigger" }] },
	{ id: "billing", name: "Billing", category: "Payments", picture: { emoji: "$" }, description: "Payments and subscriptions.",
		events: [
			{ id: "subscription-canceled", label: "Subscription canceled", kind: "trigger" },
			{ id: "create-invoice", label: "Create invoice", kind: "action", disabled: "Needs the Team plan" },
		] },
	{ id: "warehouse", name: "Data Warehouse", category: "Databases", picture: { emoji: "⛁" }, description: "Query and load tables.", disabled: "Your admin hasn’t allowed this app.",
		events: [{ id: "insert", label: "Insert rows", kind: "action" }] },
]

/** What step 1, a form response, returns: the data later steps map. */
export const formData: ReadonlyArray<MapperData> = [
	{
		step: "form", label: "1. New form response", app: "Forms", picture: { emoji: "▤" },
		fields: [
			{ path: "name", label: "Full name", type: "text", sample: "Iris Morrow" },
			{ path: "email", label: "Email", type: "email", sample: "iris@morrow.example" },
			{ path: "work_email", label: "Work email", type: "email", sample: "iris@halcyonhealth.example" },
			{ path: "company", label: "Company", type: "text", sample: "Halcyon Health" },
			{ path: "company_size", label: "Company size", type: "number", sample: "240" },
			{ path: "submitted_at", label: "Submitted at", type: "date", sample: "2026-11-30T13:40:00Z" },
		],
	},
	{
		step: "contact", label: "2. Create contact", app: "Pipeline CRM", picture: { emoji: "◆" },
		fields: [
			{ path: "id", label: "Contact ID", type: "text", sample: "c_8124" },
			{ path: "url", label: "Contact link", type: "url", sample: "https://crm.northwind.example/c/8124" },
		],
	},
]

export const operators: ReadonlyArray<MapperOperator> = [
	{ value: "equals", label: "is" },
	{ value: "contains", label: "contains" },
	{ value: "gt", label: "is more than" },
	{ value: "lt", label: "is less than" },
	{ value: "exists", label: "exists", unary: true },
]
