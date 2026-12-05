import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { BarList } from "../../../../src/BarList.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 26rem)" } })

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 })

// revenue by plan in a billing dashboard, written as money; refunds can push a row below zero
export const RevenueByPlan = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		BarList(h, {
			label: "Revenue by plan, November",
			headings: ["Plan", "Revenue"],
			format: (n) => usd.format(n),
			items: [
				{ id: "enterprise", label: "Enterprise", value: 412_000 },
				{ id: "business", label: "Business", value: 286_400 },
				{ id: "team", label: "Team", value: 98_250 },
				{ id: "starter", label: "Starter", value: 12_900 },
				{ id: "legacy", label: "Legacy (refunds)", value: -1_800 },
			],
		}),
	)

export const example = { title: "Money", description: "`format` writes each value; a value at or below zero draws no bar.", order: 1 }
