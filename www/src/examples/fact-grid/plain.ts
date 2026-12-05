import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { FactGrid } from "../../../../src/FactGrid.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	card: { display: "grid", gap: space.lg, inlineSize: "min(100%, 36rem)", padding: space.lg, borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel },
	title: { margin: 0, fontSize: font.base, fontWeight: 600 },
})

// an agent's usage this month, plain inside its card, four across with larger values
export const AgentUsage = <M>(h: Html.H<M>) =>
	h.section.attrs(sx(styles.card)).children(
		h.h3.attrs(sx(styles.title)).children("Support triage agent · December"),
		FactGrid(h, {
			label: "Usage this month",
			variant: "plain",
			size: "lg",
			columns: 4,
			facts: [
				{ label: "Runs", value: "12,408", hint: "+18% vs Nov" },
				{ label: "Success rate", value: "97.2%", tone: "success" },
				{ label: "Median time", value: "4.1s" },
				{ label: "Cost", value: "$318.40", hint: "Budget $500" },
			],
		}),
	)

export const example = { title: "Plain, inside a card", description: "`variant: \"plain\"` drops the tile borders; `columns` caps how many fit in a row.", order: 1 }
