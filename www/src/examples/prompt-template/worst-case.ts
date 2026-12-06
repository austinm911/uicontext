import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { PromptTemplate, type TemplateVariable } from "../../../../src/PromptTemplate.ts"
import { sx } from "../../../../src/Sx.ts"
import { aleksandra, longEmail, longTitle, longUrl } from "../_shared/worst-data.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 44rem)" } })

// long names and samples with nowhere to break, Chinese and Arabic samples, a variable with no
// description or sample, one used three times, one never used, and three the app doesn't offer
const variables: ReadonlyArray<TemplateVariable> = [
	{ name: "customer.name", description: "The customer's full name", sample: aleksandra.name },
	{ name: "customer.email", sample: longEmail },
	{ name: "customer.billing_address.postal_code_verification_status", description: "Whether the postal code matched the card on file", sample: "unverified" },
	{ name: "ticket.subject", description: "The ticket's subject line", sample: longTitle },
	{ name: "ticket.body", description: "What they wrote, as plain text", sample: "请尽快处理。我们周五要结账。" },
	{ name: "ticket.url", sample: longUrl },
	{ name: "agent.name", description: "Who signs the reply", sample: "نور الهدى" },
	{ name: "today" },
	{ name: "unused_but_offered_variable_with_a_very_long_name", description: "Offered, never used" },
]

const value = `You draft replies for the support team of Northwind Industries Holdings. Be brief and warm. Never promise dates, refunds or credits, and never repeat a card number even if the customer writes one.

Customer: {{customer.name}} <{{customer.email}}>
Postal code check: {{customer.billing_address.postal_code_verification_status}}
Subject: {{ticket.subject}}
Link: {{ticket.url}}
They wrote:
{{ticket.body}}

Address {{customer.name}} by name once, and again in the sign-off: "Thanks, {{customer.name}}."
Sign off as {{agent.nmae}} from {{team}} on {{ today }}. Mention {{order.id}} if there is one.`

const Message = UiSchema.TaggedEnum({ Edited: { text: Schema.String } })

export const PromptTemplateWorstCase = Html.component({
	name: "PromptTemplateWorstCase",
	model: Schema.Struct({ text: Schema.String }),
	message: Message,
}).make({
	init: () => ({ text: value }),
	update: { Edited: ($, { text }) => $.evolve({ text }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			PromptTemplate(h, {
				key: "worst",
				props: { label: "Reply instructions", value: model.text, variables, rows: 4, id: "prompt-worst" },
				onEmit: { RequestedChange: ({ value }) => Message.Edited({ text: value }) },
			}),
		),
})

export const example = { title: "Worst case" }
