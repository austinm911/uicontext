import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { PivotTable, type PivotField, type PivotRecord } from "../../../../src/PivotTable.ts"
import { sx } from "../../../../src/Sx.ts"
import { christopher, germanLabel, j, xiuying } from "../_shared/worst-data.ts"

const styles = stylex.create({ wrap: { inlineSize: "100%" } })

// 10,000 deals; a region name longer than the table, one with nowhere to break, Arabic and Japanese,
// deals with no region or owner, twelve months across, amounts from zero to billions, owners with one deal
const regions = ["North America, Caribbean and the Pacific Island territories", germanLabel, "الشرق الأوسط", "アジア太平洋", "X", null]
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const owners = [christopher.name, xiuying.name, j.name, null]

const deals: ReadonlyArray<PivotRecord> = Array.from({ length: 10_000 }, (_, i) => ({
	region: regions[(i * 7) % regions.length]!,
	month: months[i % 12]!,
	owner: owners[(i * 3) % owners.length]!,
	amount: i === 0 ? 9_999_999_999 : i % 13 === 0 ? 0 : i % 17 === 0 ? null : 2400 + ((i * 7919) % 9) * 1800,
	seats: 1 + ((i * 31) % 40),
}))

const fields: ReadonlyArray<PivotField> = [
	{ key: "region", label: "Region of the account’s billing address" },
	{ key: "month", label: "Month", order: months },
	{ key: "owner", label: "Owner" },
	{ key: "amount", label: "Revenue", measure: true, format: "currency" },
	{ key: "seats", label: "Seats", measure: true },
]

export const PivotTableWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		PivotTable(h, { key: "worst", props: { label: "Closed deals", records: deals, fields, rows: "region", columns: "month", value: "amount", locale: "en-US" } }),
	)

export const example = { title: "Worst case" }
