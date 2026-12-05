import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Accordion } from "../../../../src/Accordion.ts"

const Message = UiSchema.TaggedEnum({ ToggledQuestions: { open: Schema.Array(Schema.String) } })

const questions = [
	{ value: "seats", title: "What happens when I add seats?", answer: "You pay for the days left in the period." },
	{ value: "invoices", title: "Where are my invoices?", answer: "Settings → Billing → Invoices." },
]

export const Faq = (h: Html.H<typeof Message.Type>, open: ReadonlyArray<string>) =>
	Accordion(h, {
		items: questions,
		open,
		onOpenChange: (next) => Message.ToggledQuestions({ open: next }),
		panel: (q) => h.p.children(q.answer),
	})
