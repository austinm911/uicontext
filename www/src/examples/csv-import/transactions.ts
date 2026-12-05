import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { CsvImport, type ImportField } from "../../../../src/CsvImport.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 44rem)" } })

const fields: ReadonlyArray<ImportField> = [
	{ key: "date", label: "Date", kind: "date", required: true, aliases: ["Booking date", "Posted"] },
	{ key: "amount", label: "Amount", kind: "number", required: true },
	{ key: "payee", label: "Payee", aliases: ["Counterparty", "Description"] },
	{ key: "category", label: "Category" },
]

// a bank's export: semicolons, and a column ("Betrag") no name matches, so Amount waits for a pick
const sample = {
	name: "statement-2026-11.csv",
	text: [
		"Booking date;Counterparty;Betrag;Reference",
		"2026-11-02;Cedarline Foods;-84.20;Card 4242",
		"2026-11-03;Payroll;4200.00;Nov salary",
		"2026-11-05;Fieldstone Dental;-120.00;Invoice 2291",
		"2026-11-09;Kestrel Air;-412.65;Flight OSL",
		"2026-11-12;Refund: Lumen Health;35.00;",
		"pending;Harborview Supply;-19.99;Card 4242",
	].join("\n"),
}

export const ImportTransactions = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		CsvImport(h, { key: "statement", props: { id: "statement", noun: "transaction", fields, sample, preview: 4 } }),
	)

export const example = { title: "A required column to pick by hand", description: "Import waits until every required field has a column. Values that don't fit their field are marked in the preview.", order: 1 }
