import type { ProposedChange } from "../../../blocks/AssistantPanel.ts"
import type { ConversationMessage } from "../../../kit/Conversation.ts"
import type { Connection } from "../domain/Apps.ts"
import { assistant, builder, type Step, type Version, type Workflow } from "../domain/Workflow.ts"
import { fresh } from "../../shared/clock.ts"

// The sample workspace the in-memory service starts from: three workflows with their versions,
// the accounts they use, runs played from their steps, and what the assistant has proposed. Delete
// this file once your backend serves real workflows.

const step = (s: Partial<Step> & Pick<Step, "id" | "kind" | "app" | "event">): Step => ({
	account: null, title: null, fields: {}, disabled: false, test: null, sample: null, paths: [], ...s,
})
const rule = (left: string, op: string, right = "") => JSON.stringify({ match: "all", rules: [{ left, op, right }] })
const tested = (at: string) => ({ status: "succeeded" as const, at, input: {}, output: {}, stale: false })

export const seedConnections: ReadonlyArray<Connection> = [
	{ id: "crm-sales", app: "crm", label: "Sales team · sales@northwind.example", status: "connected" },
	{ id: "chat-northwind", app: "chat", label: "Northwind workspace", status: "connected" },
	{ id: "mail-maya", app: "mail", label: "maya@northwind.example", status: "expired", reason: "the sign-in expired on Nov 24." },
	{ id: "billing-main", app: "billing", label: "Northwind billing", status: "connected" },
]

const leadIntake: ReadonlyArray<Step> = [
	step({ id: "form", kind: "trigger", app: "forms", event: "new-response", fields: { form: "inquiries" }, sample: "resp-118", test: tested(fresh("2026-11-30T13:38:00Z")) }),
	step({ id: "has-email", kind: "filter", app: "filter", event: "only-if", fields: { conditions: rule("{{form.email}}", "exists") } }),
	step({
		id: "size", kind: "paths", app: "paths", event: "split", title: "Split by company size",
		paths: [
			{
				id: "big", label: "Large company", conditions: rule("{{form.company_size}}", "gt", "200"),
				steps: [
					step({ id: "contact", kind: "action", app: "crm", event: "create-contact", account: "crm-sales", test: tested(fresh("2026-11-30T13:39:00Z")),
						fields: { email: "{{form.email}}", name: "{{form.name}}", company: "{{form.company}}", stage: "qualified", owner: "jonah" } }),
					step({ id: "notify", kind: "action", app: "chat", event: "send-channel", account: "chat-northwind",
						fields: { channel: "#sales", message: "New lead: {{form.name}} from {{form.company}} ({{form.company_size}} people). {{contact.url}}", notify: "true" } }),
				],
			},
			{
				id: "small", label: "Everyone else", conditions: rule("", ""),
				steps: [
					step({ id: "reply", kind: "action", app: "mail", event: "send-email", account: "mail-maya",
						fields: { to: "{{form.email}}", subject: "Thanks for getting in touch, {{form.name}}", body: "Hi {{form.name}},\n\nThanks for your note. Here’s our pricing guide, and a link to book a call." } }),
				],
			},
		],
	}),
	step({ id: "log", kind: "action", app: "sheets", event: "add-row", disabled: true, fields: { values: "{{form.name}}\n{{form.company}}" } }),
]

const digest: ReadonlyArray<Step> = [
	step({ id: "weekly", kind: "trigger", app: "schedule", event: "weekly", fields: { day: "monday", time: "09:00" }, sample: "next", test: tested(fresh("2026-11-23T08:00:00Z")) }),
	step({ id: "deal", kind: "search", app: "crm", event: "find-contact", account: "crm-sales", title: "Find the week’s top contact", fields: { email: "jonah@northwind.example" }, test: tested(fresh("2026-11-23T08:01:00Z")) }),
	step({ id: "wait", kind: "delay", app: "delay", event: "for", fields: { amount: "5", unit: "minutes" } }),
	step({ id: "post", kind: "action", app: "chat", event: "send-channel", account: "chat-northwind", test: tested(fresh("2026-11-23T08:02:00Z")),
		fields: { channel: "#sales", message: "Week {{weekly.week}}: {{deal.owner}} has the most new contacts. Nice work.", notify: "false" } }),
]

const churn: ReadonlyArray<Step> = [
	step({ id: "canceled", kind: "trigger", app: "billing", event: "subscription-canceled", account: "billing-main", sample: "sub-77", test: tested(fresh("2026-11-20T10:00:00Z")) }),
	step({ id: "update", kind: "action", app: "crm", event: "update-contact", account: "crm-sales", fields: { email: "{{canceled.email}}", stage: "churned" }, test: tested(fresh("2026-11-20T10:01:00Z")) }),
	step({ id: "owner", kind: "action", app: "chat", event: "send-direct", account: "chat-northwind", fields: { person: "{{update.owner_email}}", message: "" } }),
]

export const seedWorkflows: ReadonlyArray<Workflow> = [
	{ id: "lead-intake", title: "New lead intake", description: "Route website inquiries: big companies to sales, everyone else gets a reply.", status: "draft", live: null, changed: true, alerts: true, steps: leadIntake },
	{ id: "pipeline-digest", title: "Weekly pipeline digest", description: "Post the week’s top contact owner to #sales every Monday.", status: "on", live: 3, changed: false, alerts: true, steps: digest },
	{ id: "churn-alert", title: "Churn alert", description: "Tell the account owner when a customer cancels.", status: "off", live: 1, changed: true, alerts: false, steps: churn },
]

export const seedVersions: Readonly<Record<string, ReadonlyArray<Version>>> = {
	"pipeline-digest": [
		{ number: 3, at: fresh("2026-11-16T15:20:00Z"), by: "Maya Chen", note: "Wait five minutes so the CRM finishes its nightly sync.", steps: digest },
		{ number: 2, at: fresh("2026-11-02T11:05:00Z"), by: "Jonah Okafor", note: "Name the top owner in the message.", steps: digest.filter((s) => s.id !== "wait") },
		{ number: 1, at: fresh("2026-10-26T09:40:00Z"), by: "Maya Chen", note: "", steps: [digest[0]!, digest[3]!] },
	],
	"churn-alert": [{ number: 1, at: fresh("2026-11-20T10:30:00Z"), by: "Priya Raman", note: "First version.", steps: churn.slice(0, 2) }],
}

/** Runs the sample service plays from the steps above when it starts, oldest last. */
export const seedRuns: ReadonlyArray<{ readonly workflow: string; readonly at: string; readonly trigger: string; readonly test: boolean; readonly sample?: string }> = [
	{ workflow: "lead-intake", at: fresh("2026-11-30T13:42:00Z"), trigger: "Test", test: true, sample: "resp-117" },
	{ workflow: "lead-intake", at: fresh("2026-11-30T13:40:00Z"), trigger: "Test", test: true, sample: "resp-118" },
	{ workflow: "pipeline-digest", at: fresh("2026-11-30T09:00:00Z"), trigger: "Schedule", test: false },
	{ workflow: "pipeline-digest", at: fresh("2026-11-23T09:00:00Z"), trigger: "Schedule", test: false },
	{ workflow: "pipeline-digest", at: fresh("2026-11-16T09:00:00Z"), trigger: "Schedule", test: false },
]

export const seedConversations: Readonly<Record<string, ReadonlyArray<ConversationMessage>>> = {
	"lead-intake": [
		{ id: "ask-0", actor: builder, at: fresh("2026-11-30T13:40:00Z"), body: "Make sure sales hears about every big lead, and stop the reply failing." },
		{ id: "answer-0", actor: assistant, at: fresh("2026-11-30T13:40:00Z"), reasoning: { seconds: 5 },
			body: "The last test failed at the reply: the Mail account’s sign-in expired, so reconnect it. I’d also use the work email for contacts, and post big leads where the account team reads them." },
	],
}

// Each proposal changes one field of one step; accepting applies `after`, undo restores `before`.
export const seedProposals: Readonly<Record<string, ReadonlyArray<{ readonly field: string; readonly change: ProposedChange }>>> = {
	"lead-intake": [
		{
			field: "email",
			change: {
				id: "work-email", title: "Use the work email for contacts", status: "proposed",
				target: { id: "contact", label: "Step 3A.1 · Create contact" },
				change: { _tag: "Diff", kind: "code", before: "{{form.email}}", after: "{{form.work_email}}" },
			},
		},
		{
			field: "channel",
			change: {
				id: "accounts-channel", title: "Post big leads in #new-accounts", status: "proposed",
				target: { id: "notify", label: "Step 3A.2 · Send channel message" },
				change: { _tag: "Diff", kind: "code", before: "#sales", after: "#new-accounts" },
			},
		},
	],
}
