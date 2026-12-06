import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { AnnotationSpan, TextAnnotator } from "../../../../src/TextAnnotator.ts"
import { sx } from "../../../../src/Sx.ts"
import { aleksandra, germanLabel, longEmail, longUrl } from "../_shared/worst-case.ts"

// All nine labels, one named with a German compound; a URL and an email with nowhere to break, an
// Arabic sentence, a Chinese run with no spaces (one word to the annotator), emoji, a one-letter
// name, money in the billions and a label stretched across a whole sentence.

const styles = stylex.create({ wrap: { inlineSize: "100%" } })

const text = `From ${aleksandra.name}, ${longEmail}

J at Northwind Industries Holdings (Registration No. HRB 123456 B) was charged $1,284,903,117.42 on 29 February 2032 for invoice INV-10482. 🧾🦊

Details: ${longUrl}

يجب أن يظهر اسم الشركة كاملاً في الفاتورة.

王秀英说发票上的公司名称被截断了。`

const at = (phrase: string, label: string) => {
	const start = text.indexOf(phrase)
	return { start, end: start + phrase.length, label }
}

const start: ReadonlyArray<AnnotationSpan> = [
	at(aleksandra.name, "person"),
	at(longEmail, "email"),
	at("J", "person"),
	at("Northwind Industries Holdings (Registration No. HRB 123456 B)", "org"),
	at("$1,284,903,117.42", "money"),
	at(longUrl, "link"),
	at("يجب أن يظهر اسم الشركة كاملاً في الفاتورة.", "complaint"),
	at("王秀英说发票上的公司名称被截断了。", "complaint"),
]

const labels = [
	{ id: "person", name: "Person" },
	{ id: "org", name: "Organization" },
	{ id: "money", name: "Amount" },
	{ id: "date", name: "Date" },
	{ id: "ref", name: "Reference" },
	{ id: "email", name: "Email" },
	{ id: "link", name: "Link" },
	{ id: "complaint", name: "Complaint about the invoice layout" },
	{ id: "settings", name: germanLabel },
]

const Message = UiSchema.TaggedEnum({ Labeled: { spans: Schema.Array(AnnotationSpan) } })

export const TextAnnotatorWorstCase = Html.component({
	name: "TextAnnotatorWorstCase",
	model: Schema.Struct({ spans: Schema.Array(AnnotationSpan) }),
	message: Message,
}).make({
	init: () => ({ spans: start }),
	update: { Labeled: ($, { spans }) => $.evolve({ spans }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			TextAnnotator(h, {
				key: "worst",
				props: { id: "worst", label: "Ticket 10482", text, labels, value: model.spans },
				onEmit: { RequestedChange: ({ value }) => Message.Labeled({ spans: value }) },
			}),
		),
})

export const example = { title: "Worst case" }
