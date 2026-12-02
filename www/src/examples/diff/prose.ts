import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Diff, InlineDiff } from "../../../../src/kit/Diff.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

// Text, not code: a workflow step's instructions an assistant rewrote, and the same kind of change
// inline, for a sentence inside a paragraph.

const styles = stylex.create({
	column: { display: "flex", flexDirection: "column", gap: space.xl, inlineSize: "100%", maxInlineSize: 640 },
	caption: { margin: 0, marginBlockEnd: space.xs, fontSize: font.xs, color: color.muted },
})

export const TextChanges = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.column)).children(
		Diff(h, {
			props: {
				id: "step-3",
				agentId: "diff-step",
				title: "Step 3: Filter",
				kind: "text",
				before: 'Only continue if the email subject contains "invoice".\nSend the attachment to the finance folder.',
				after: 'Only continue if the email subject contains "invoice" or "receipt".\nSend the attachment to the finance folder.',
			},
		}),
		h.div.children(
			h.p.attrs(sx(styles.caption)).children("Suggested rewrite"),
			InlineDiff(h, {
				label: "Suggested rewrite",
				before: "We will ship the export fix on Thursday, pending a final review from the team.",
				after: "We ship the export fix on Friday, after Grace reviews it.",
			}),
		),
	)

export const example = {
	title: "Text changes",
	description: "`kind: \"text\"` drops line numbers for prose. `InlineDiff` marks the changed words inside a sentence.",
	order: 4,
}
