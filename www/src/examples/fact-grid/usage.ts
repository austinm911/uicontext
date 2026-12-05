import type { Html } from "effect/ui/html"
import { FactGrid } from "../../../../src/FactGrid.ts"

export const Account = <M>(h: Html.H<M>) =>
	FactGrid(h, { label: "Account", facts: [{ label: "Plan", value: "Business" }, { label: "Seats", value: "48 of 50", tone: "warning" }] })
