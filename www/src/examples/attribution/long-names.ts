import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { Attribution } from "../../../../src/kit/Attribution.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"

// A narrow side panel: the line wraps between parts, and a name too long for the panel ends in an
// ellipsis, with the whole name in its tooltip.

const styles = stylex.create({
	panel: {
		inlineSize: 240,
		maxInlineSize: "100%",
		padding: space.md,
		borderRadius: corner.control,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
	},
})

const agent: Actor = { id: "renewals", name: "Enterprise renewals assistant for the Northwind Freight account team", kind: "agent" }
const person: Actor = { id: "mk", name: "Maximilian Kowalczyk-Oyelaran", kind: "person" }

export const NarrowPanel = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.panel)).children(
		Attribution(h, { action: "Drafted", actor: agent, onBehalfOf: person, via: "the shared inbox", at: "2026-12-01T08:45:00Z", timeZone: "UTC" }),
	)

export const example = {
	title: "Long names",
	description: "Parts wrap onto the next line; a single name longer than the line is cut with an ellipsis.",
	order: 2,
}
