import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Accordion } from "../../../../src/Accordion.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 34rem)" }, answer: { margin: 0 } })

const questions = [
	{
		value: "proration",
		title: "What happens when I add seats mid-month?",
		answer: "You pay for the days left in the period. The charge shows on your next invoice as a separate line.",
	},
	{
		value: "downgrade",
		title: "Can I move to a smaller plan?",
		answer: "Yes. The change starts at the next renewal, and you keep every feature until then. Projects over the new limit become read-only, not deleted.",
	},
	{
		value: "invoice",
		title: "Where do I find past invoices?",
		answer: "Settings → Billing → Invoices. Each one downloads as a PDF with your company's tax ID on it.",
	},
	{
		value: "refund",
		title: "Do you refund unused time after I cancel an annual plan that renewed by mistake?",
		answer: "Within 14 days of a renewal, yes: write to billing and we refund the whole year.",
	},
]

const Message = UiSchema.TaggedEnum({ ToggledQuestions: { open: Schema.Array(Schema.String) } })

export const BillingFaq = Html.component({
	name: "BillingFaq",
	model: Schema.Struct({ open: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ open: ["proration"] }),
	update: { ToggledQuestions: ($, { open }) => $.evolve({ open }) },
	view: (h, { open }) =>
		h.div.attrs(sx(styles.wrap)).children(
			Accordion(h, {
				items: questions,
				open,
				onOpenChange: (next) => Message.ToggledQuestions({ open: next }),
				panel: (q) => h.p.attrs(sx(styles.answer)).children(q.answer),
			}),
		),
})

export const example = { title: "Questions, one open at a time" }
