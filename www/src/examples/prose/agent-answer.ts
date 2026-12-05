import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Prose } from "../../../../src/kit/Prose.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"

// An agent's answer in a narrow side panel: a short list, a table that scrolls inside its box
// rather than widening the panel, and a command to copy.

const styles = stylex.create({
	panel: {
		inlineSize: "min(100%, 22rem)",
		padding: space.lg,
		borderRadius: corner.card,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		backgroundColor: color.panel,
	},
})

const answer = [
	"Three invoices failed last night, all with the same decline code:",
	"",
	"| Invoice | Customer | Amount | Code |",
	"| --- | --- | ---: | --- |",
	"| INV-2291 | Halcyon Health | $4,120.00 | `do_not_honor` |",
	"| INV-2294 | Northwind Freight | $860.50 | `do_not_honor` |",
	"| INV-2302 | Juniper Labs | $1,975.00 | `do_not_honor` |",
	"",
	"1. The retry job ran once instead of three times.",
	"2. Each card was charged with the first attempt's key.",
	"",
	"Run them again by hand:",
	"",
	"```bash",
	"billing retry INV-2291 INV-2294 INV-2302",
	"```",
].join("\n")

export const AgentAnswer = <M>(h: Html.H<M>) => Prose(h, answer, { style: styles.panel })

export const example = {
	title: "An answer in a side panel",
	description: "Tables and code scroll inside their own boxes, so a narrow panel never scrolls sideways.",
	order: 2,
}
