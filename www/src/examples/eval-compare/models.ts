import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { EvalCompare, type EvalCase } from "../../../../src/EvalCompare.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "100%" } })

// three model sizes pulling fields out of invoices, scored by a grader with no pass/fail checks
const cases: ReadonlyArray<EvalCase> = [
	{
		id: "inv-0193",
		input: "Extract vendor, total and due date: \"Birchwood Paper · Invoice 0193 · Total due €1,284.00 by 14 April\"",
		outputs: {
			small: { text: "{ vendor: \"Birchwood Paper\", total: 1284, due: \"04-14\" }", score: 0.71, latencyMs: 310 },
			medium: { text: "{ vendor: \"Birchwood Paper\", total: 1284.00, currency: \"EUR\", due: \"2026-04-14\" }", score: 0.97, latencyMs: 690 },
			large: { text: "{ vendor: \"Birchwood Paper\", total: 1284.00, currency: \"EUR\", due: \"2026-04-14\" }", score: 0.97, latencyMs: 1840 },
		},
	},
	{
		id: "inv-0207",
		input: "Extract vendor, total and due date: \"Paid in full, thank you. Harbor Print Co. $312.50\"",
		outputs: {
			small: { text: "{ vendor: \"Harbor Print Co.\", total: 312.5, due: null }", score: 0.9, latencyMs: 280 },
			medium: { text: "{ vendor: \"Harbor Print Co.\", total: 312.50, currency: \"USD\", due: null, paid: true }", score: 1, latencyMs: 640 },
			large: { text: "{ vendor: \"Harbor Print Co.\", total: 312.50, currency: \"USD\", due: null, paid: true }", score: 1, latencyMs: 1710 },
		},
	},
	{
		id: "inv-0211",
		input: "Extract vendor, total and due date: \"Due on receipt — Atelier Lumen — 3 x 420 = 1 260 CHF\"",
		outputs: {
			small: { text: "{ vendor: \"Atelier Lumen\", total: 420 }", score: 0.32, latencyMs: 300 },
			medium: { text: "{ vendor: \"Atelier Lumen\", total: 1260, currency: \"CHF\", due: \"on receipt\" }", score: 0.94, latencyMs: 720 },
			large: { text: "{ vendor: \"Atelier Lumen\", total: 1260.00, currency: \"CHF\", due: \"on receipt\" }", score: 0.96, latencyMs: 1950 },
		},
	},
]

export const ModelSizes = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		EvalCompare(h, {
			key: "models",
			props: {
				id: "models",
				label: "Invoice extraction by model size",
				variants: [
					{ id: "small", name: "Small", detail: "fastest" },
					{ id: "medium", name: "Medium" },
					{ id: "large", name: "Large", detail: "slowest" },
				],
				cases,
			},
		}),
	)

export const example = { title: "Three at once", description: "Scores without pass/fail checks: the head compares mean score and latency, and Medium matches Large at a third of the wait.", order: 1 }
