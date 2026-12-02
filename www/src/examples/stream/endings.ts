import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { Stream } from "../../../../src/kit/Stream.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "Waiting and how a reply ends",
	description: "Before the first word it says it's thinking; at the end it says whether the reply finished, who stopped it, or why it failed.",
	order: 2,
}

const grace: Actor = { id: "grace", name: "Grace Hopper", kind: "person" }

const styles = stylex.create({
	list: { display: "grid", gap: space.xl, inlineSize: "min(100%, 36rem)" },
	label: { margin: 0, marginBlockEnd: space.xs, fontSize: font.xs, color: color.faint },
})

// a labelled case; the caller adds the reply as its next child
const Case = <M>(h: Html.H<M>, label: string) => h.div.children(h.p.attrs(sx(styles.label)).children(label))

export const ReplyEndings = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.list)).children(
		Case(h, "Waiting").children(Stream(h, { key: "end-waiting", status: "waiting", text: "", waitingLabel: "Reading 14 files…" })),
		Case(h, "Finished").children(
			Stream(h, {
				key: "end-done",
				status: "succeeded",
				text: "All 212 tests pass. The flaky `checkout.spec.ts` now waits for the payment frame instead of sleeping.",
				reasoning: { seconds: 38, text: "Run the suite three times and compare which tests fail." },
			}),
		),
		Case(h, "Stopped by a person").children(
			Stream(h, {
				key: "end-stopped",
				status: "stopped",
				stoppedBy: grace,
				text: "I'll start by renaming every `customerId` column to",
			}),
		),
		Case(h, "Failed").children(
			Stream(h, {
				key: "end-failed",
				status: "failed",
				failure: "The model took too long to answer. Nothing was changed.",
				text: "",
			}),
		),
	)
