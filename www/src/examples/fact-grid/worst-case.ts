import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { FactGrid } from "../../../../src/FactGrid.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { christopher, germanLabel, longEmail } from "../_shared/worst-data.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xl, inlineSize: "min(100%, 30rem)" } })

// values and labels too long for a tile, huge money, zero, Arabic, Japanese, a one-letter value; then a single fact
export const FactGridWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		FactGrid(h, {
			label: "Northwind Industries Holdings",
			facts: [
				{ label: "Lifetime value", value: "$1,284,000,000.00", hint: "+1,284% since the first invoice in 2003" },
				{ label: "Seats", value: "10,000 of 10,000", tone: "danger", hint: "0 left" },
				{ label: germanLabel, value: "Alle aus" },
				{ label: "Owner", value: christopher.name, hint: longEmail },
				{ label: "الخطة", value: "المؤسسات", hint: "تتجدد في ١ مارس" },
				{ label: "未対応のチケット", value: "0", tone: "success" },
				{ label: "Tier", value: "x" },
			],
		}),
		FactGrid(h, { label: "This agent", size: "lg", facts: [{ label: "Runs", value: "1" }] }),
	)

export const example = { title: "Worst case" }
