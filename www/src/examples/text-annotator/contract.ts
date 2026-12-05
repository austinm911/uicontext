import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { TextAnnotator } from "../../../../src/TextAnnotator.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 52rem)" } })

const text = `7. Term and termination. This agreement starts on the Effective Date and runs for twelve (12) months. Either party may end it with thirty (30) days' written notice. The Customer may end it at once if the Supplier misses the service level in any two consecutive months. Fees paid for the remaining term are refunded pro rata.`

const span = (phrase: string, label: string) => {
	const start = text.indexOf(phrase)
	return { start, end: start + phrase.length, label }
}

// a lawyer's review of a contract clause, closed: the labels are there to read
export const ContractClause = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		TextAnnotator(h, {
			key: "clause",
			props: {
				id: "clause",
				label: "Clause 7",
				text,
				readOnly: true,
				labels: [
					{ id: "term", name: "Term", hue: "indigo" },
					{ id: "notice", name: "Notice period", hue: "orange" },
					{ id: "risk", name: "Risk", hue: "red" },
					{ id: "money", name: "Refund", hue: "green" },
				],
				value: [
					span("twelve (12) months", "term"),
					span("thirty (30) days' written notice", "notice"),
					span("end it at once if the Supplier misses the service level in any two consecutive months", "risk"),
					span("refunded pro rata", "money"),
				],
			},
		}),
	)

export const example = { title: "Read only", description: "Labels with their own colors, kept for reading.", order: 1 }
