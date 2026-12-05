import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { FactGrid } from "../../../../src/FactGrid.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 30rem)" } })

// a customer's account at a glance, in a help desk's side panel
export const AccountFacts = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		FactGrid(h, {
			label: "Northwind Traders",
			facts: [
				{ label: "Plan", value: "Business", hint: "Annual, renews 1 March" },
				{ label: "Seats", value: "48 of 50", tone: "warning", hint: "2 left" },
				{ label: "Lifetime value", value: "$148,200" },
				{ label: "Open tickets", value: "3", hint: "1 breached SLA", tone: "danger" },
				{ label: "CSAT", value: "94%", tone: "success", hint: "+3 pts this quarter" },
				{ label: "Customer since", value: "Aug 2021" },
			],
		}),
	)

export const example = { title: "An account at a glance" }
