import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Summary } from "../../../../src/kit/Summary.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	column: { display: "grid", gap: space.lg, inlineSize: "min(100%, 34rem)" },
})

const silent = {
	RequestedGenerate: () => undefined,
	RequestedRegenerate: () => undefined,
	RequestedStop: () => undefined,
	RequestedOpenSource: () => undefined,
}

export const SummaryUnavailable = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.column)).children(
		Summary(h, {
			key: "refused",
			props: {
				id: "ops-weekly",
				agentId: "summary-refused",
				title: "Weekly summary",
				status: "refused",
				text: "",
				sources: [],
				notice: "Your workspace used its AI credits for December. An admin can add more in Billing.",
			},
			onEmit: silent,
		}),
		Summary(h, {
			key: "empty",
			props: {
				id: "ask-pages",
				agentId: "summary-empty",
				title: "Answer",
				status: "empty",
				text: "",
				sources: [],
				notice: "No answer in the pages you can see. Try other words, or ask someone with access.",
			},
			onEmit: silent,
		}),
		Summary(h, {
			key: "viewer",
			props: {
				id: "handbook",
				agentId: "summary-viewer",
				title: "Page summary",
				status: "idle",
				text: "",
				sources: [],
				// a viewer can read summaries others made, but not start one
				can: [],
				usage: "No summary yet. Editors can generate one.",
			},
			onEmit: silent,
		}),
	)

export const example = {
	title: "Refused, empty and read-only",
	description: "Out of credits, nothing to say, and a viewer who can't start a run: each says why in a sentence.",
	order: 3,
}
