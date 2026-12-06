import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Ask } from "../../../../src/Ask.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { bot, christopher, germanLabel, longEmail, longTitle, worstActors } from "../_shared/worst-data.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.xl, inlineSize: "min(100%, 32rem)" },
})

// every hard name as an option, with long descriptions; a German word with nowhere to break
const people = worstActors.map((a) => ({ value: a.id, label: a.name }))

export const QuestionWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		Ask(h, {
			key: "worst-options",
			props: {
				id: "worst-options",
				actor: bot,
				question: `Who should own “${longTitle}” while the current owner is on leave until 3 March 2027?`,
				detail: `I’ll reassign all 1,284 open invoices and email ${longEmail} once you pick.`,
				options: [
					...people,
					{ value: "settings", label: germanLabel, description: "Leave it unassigned and change who gets notified about it in the workspace notification settings instead." },
				],
				other: "Someone not on this list",
				expires: "Expires in 29 days",
				can: ["answer"],
			},
		}),
		Ask(h, {
			key: "worst-typed",
			props: {
				id: "worst-typed",
				actor: bot,
				question: "كم عدد الفواتير التي يجب استردادها؟",
				input: { kind: "number", unit: "invoices", min: 0, max: 10_000 },
				can: ["answer"],
			},
		}),
		Ask(h, {
			key: "worst-answered",
			props: {
				id: "worst-answered",
				actor: bot,
				question: "Ok?",
				options: [{ value: "y", label: "Y" }, { value: "n", label: "N" }],
				answer: { value: "y", actor: christopher },
				can: ["answer"],
			},
		}),
	)

export const example = { title: "Worst case" }
