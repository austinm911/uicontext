import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Stat } from "../../../../src/charts/Stat.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	row: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))", gap: space.lg, inlineSize: "100%" },
})

// Loading, no value yet, no change, a linked report, and a number too big for the card.
export const StatStates = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.row)).children(
		Stat(h, { label: "Net revenue retention", value: null, loading: true }),
		Stat(h, { label: "Refunds this month", value: null, change: { value: 0, period: "vs last month" } }),
		Stat(h, { label: "Uptime, last 30 days", value: 0.9998, format: { style: "percent", digits: 2 }, change: { value: 0, period: "vs last 30 days" }, good: "neither" }),
		Stat(h, { label: "API requests served this year across every region", value: 48_213_904_117, change: { value: 1.84, period: "vs last year" }, href: "#requests" }),
	)

export const example = { title: "States", description: "Loading, empty, unchanged, linked, and a very large number." }
