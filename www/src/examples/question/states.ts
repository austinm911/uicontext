import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { Ask } from "../../../../src/Ask.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.xl, inlineSize: "min(100%, 32rem)" },
})

const scout: Actor = { id: "scout", name: "Scout", kind: "agent" }
const mira: Actor = { id: "mira", name: "Mira Patel", kind: "person" }
const options = [
	{ value: "mira", label: "Mira Patel" },
	{ value: "queue", label: "Leave it in the Payments queue" },
]

export const AskStates = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		Ask(h, {
			key: "answered",
			props: { id: "states-answered", actor: scout, question: "Who should own PAY-412 while Ben is out?", options, answer: { value: "mira", actor: mira }, can: ["answer"] },
			onEmit: { RequestedAnswer: () => undefined },
		}),
		Ask(h, {
			key: "closed",
			props: { id: "states-closed", actor: scout, question: "Should I reopen ENG-88?", options, closed: "No answer in 30 minutes, so Scout left it closed.", can: ["answer"] },
			onEmit: { RequestedAnswer: () => undefined },
		}),
		Ask(h, {
			key: "read-only",
			props: { id: "states-read-only", actor: scout, question: "Which card should the refund go to?", options, whoMayAnswer: "Only Mira can answer: she owns the account.", can: [] },
			onEmit: { RequestedAnswer: () => undefined },
		}),
	)

export const example = {
	title: "Answered, closed and read-only",
	description: "Once answered, the card shows the answer and who gave it. A question that ran out says why; someone who can't answer sees who can.",
	order: 3,
}
