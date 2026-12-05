import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { PivotTable, type PivotField, type PivotRecord } from "../../../../src/PivotTable.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "100%" } })

const regions = ["North America", "Europe", "Asia Pacific", "Latin America"]
const quarters = ["Q1", "Q2", "Q3", "Q4"]
const plans = ["Team", "Business", "Enterprise"]
const owners = ["Ada Okafor", "Tomás García", "Priya Raman", "Wei Chen"]

// a year of closed deals, fixed so every visit reads the same
const deals: ReadonlyArray<PivotRecord> = Array.from({ length: 160 }, (_, i) => ({
	region: regions[(i * 7) % 4]!,
	quarter: quarters[Math.floor(i / 40)]!,
	plan: plans[(i * 5) % 3]!,
	owner: owners[(i * 3) % 4]!,
	amount: 2400 + ((i * 7919) % 9) * 1800 + (plans[(i * 5) % 3] === "Enterprise" ? 24000 : 0),
	seats: 5 + ((i * 31) % 40),
}))

const fields: ReadonlyArray<PivotField> = [
	{ key: "region", label: "Region", order: regions },
	{ key: "quarter", label: "Quarter", order: quarters },
	{ key: "plan", label: "Plan", order: plans },
	{ key: "owner", label: "Owner" },
	{ key: "amount", label: "Revenue", measure: true, format: "currency" },
	{ key: "seats", label: "Seats", measure: true },
]

// change Rows, Columns and Values; a column's header sorts the rows by it
export const RevenueByRegion = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		PivotTable(h, { key: "deals", props: { label: "Closed deals", records: deals, fields, rows: "region", columns: "quarter", value: "amount" } }),
	)

export const example = { title: "Revenue by region and quarter" }
