import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type Citation, CitedProse } from "../../../../src/kit/Cite.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"

// An issue's summary, written by an agent from the thread and two linked records. Each claim
// points at what it came from; one source was deleted since, and says so.

const styles = stylex.create({
	card: {
		inlineSize: "min(100%, 30rem)",
		marginBlockStart: space.xxl,
		padding: space.lg,
		borderRadius: corner.card,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		backgroundColor: color.panel,
		fontSize: font.sm,
	},
})

const sources: ReadonlyArray<Citation> = [
	{ id: "c1", label: "1", title: "Ben Okafor's comment, Dec 1", kind: "comment", source: "PAY-398", snippet: "Card retries fail with declined since the 5 PM deploy." },
	{ id: "c2", label: "2", title: "Deploy 2026.12.01-3", kind: "row", source: "Deploys", href: "#deploys", snippet: "Changed: idempotency key now built from the cart id." },
	{ id: "c3", label: "3", title: "Rollback checklist", kind: "page", source: "Runbooks", unavailable: true },
]

const summary =
	"Retries have failed since the evening deploy [1], which started building the idempotency key from the cart id [2]. " +
	"Mira rolled back at 10:02 following the old checklist [3]; nobody has confirmed retries work again."

export const IssueSummary = <M>(h: Html.H<M>) => h.div.attrs(sx(styles.card)).children(CitedProse(h, summary, sources))

export const example = {
	title: "A summary with its sources",
	description: "`[n]` markers become chips; a link opens its record, and a deleted source still says what it was.",
	order: 2,
}
