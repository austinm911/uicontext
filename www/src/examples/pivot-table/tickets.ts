import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { PivotTable, type PivotField, type PivotRecord } from "../../../../src/PivotTable.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 40rem)" } })

const teams = ["Billing", "Platform", "Mobile", "Growth"]
const priorities = ["Urgent", "High", "Medium", "Low"]

// open tickets counted by team and priority: no measure, so records are counted
const tickets: ReadonlyArray<PivotRecord> = Array.from({ length: 87 }, (_, i) => ({
	team: teams[(i * 3) % 4]!,
	priority: priorities[Math.min(3, Math.floor(((i * 13) % 20) / 5))]!,
	age: 1 + ((i * 17) % 30),
}))

const fields: ReadonlyArray<PivotField> = [
	{ key: "team", label: "Team" },
	{ key: "priority", label: "Priority", order: priorities },
	{ key: "age", label: "Age in days", measure: true },
]

export const TicketsByTeam = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		PivotTable(h, { key: "tickets", props: { id: "tickets", label: "Open tickets", records: tickets, fields, rows: "team", columns: "priority" } }),
	)

export const example = { title: "Counting records", description: "With no value chosen, each cell counts its records. Pick Age in days and Average to see how long tickets wait.", order: 1 }
