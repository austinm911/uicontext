import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { CsvImport, type ImportField } from "../../../../src/CsvImport.ts"
import { sx } from "../../../../src/Sx.ts"
import { longEmail, longTitle } from "../_shared/worst-case.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 44rem)" } })

const fields: ReadonlyArray<ImportField> = [
	{ key: "email", label: "Email", kind: "email", required: true, aliases: ["E-mail address"] },
	{ key: "name", label: "Name", aliases: ["Full legal name as it appears on the contract"] },
	{ key: "amount", label: "Lifetime contract value", kind: "number", aliases: ["Lifetime contract value (USD, before tax and discounts)"] },
	{ key: "renewal", label: "Renewal", kind: "date", aliases: ["Next renewal date"] },
	{ key: "notes", label: "Notes", aliases: ["Account notes"] },
]

const quote = (cell: string) => (/[",\n]/u.test(cell) ? `"${cell.replaceAll("\"", "\"\"")}"` : cell)

const hard = [
	[longEmail, "Christopher Alexander Montgomery III", "1284000000.00", "2099-12-31", longTitle],
	["j@example.com", "J", "0", "2026-12-01", ""],
	["xiuying@example.cn", "王秀英", "88000", "2027-01-15", "续约前联系采购部门"],
	["layla@example.com", "ليلى الحسيني", "12,5", "2027-03-01", "تواصل مع قسم المشتريات قبل التجديد"],
	["", "🦊 Fox", "", "", "No email: skipped"],
	["not-an-email", "Konstantin Oberhauser-Wettstein", "twelve", "someday", "Bad email, amount and date"],
]

// 10,000 rows with long headers, a value with nowhere to break, Chinese and Arabic, empty cells and
// values of the wrong kind
const sample = {
	name: "crm-export-all-accounts-including-archived-2026-12-01-final-v3.csv",
	text: [
		["E-mail address", "Full legal name as it appears on the contract", "Lifetime contract value (USD, before tax and discounts)", "Next renewal date", "Account notes", "Internal account owner (do not import)"].join(","),
		...hard.map((row) => [...row, "Wei"].map(quote).join(",")),
		...Array.from({ length: 10_000 - hard.length }, (_, i) => `person${i}@example.com,Person ${i},${(i * 37) % 90_000},2027-0${(i % 9) + 1}-15,,Ada`),
	].join("\n"),
}

export const CsvImportWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		CsvImport(h, { key: "worst", props: { id: "csv-worst", noun: "account", fields, sample, preview: 8 } }),
	)

export const example = { title: "Worst case", description: "Try the file: 10,000 rows, long headers and values that don't fit." }
