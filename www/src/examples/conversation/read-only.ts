import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { Conversation } from "../../../../src/kit/Conversation.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 36rem)" },
})

const grace: Actor = { id: "grace", name: "Grace Hopper", kind: "person" }
const alan: Actor = { id: "alan", name: "Alan Turing", kind: "person" }
const scout: Actor = { id: "scout", name: "Scout", kind: "agent" }

// A transcript for an audit page or an export: no actions, no composer, grouped by author
export const RunTranscript = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		Conversation(h, {
			label: "Incident review transcript",
			me: grace.id,
			timeZone: "UTC",
			messages: [
				{ id: "t1", actor: alan, at: "2026-11-30T16:02:00Z", body: "The nightly export failed again at the invoices step." },
				{ id: "t2", actor: alan, at: "2026-11-30T16:03:00Z", body: "Second night in a row, same step." },
				{
					id: "t3",
					actor: scout,
					onBehalfOf: alan,
					at: "2026-11-30T16:04:00Z",
					body: "The invoices table grew past the export's **5,000 row** page limit on Friday. Paging the query fixes it; I opened a draft change.",
				},
				{ id: "t4", actor: grace, at: "2026-11-30T16:10:00Z", body: "Thanks. Merged it, and tonight's run finished in 4 minutes." },
			],
		}),
	)

export const example = {
	title: "Read-only",
	description: "`Conversation` renders a transcript without actions, for history, exports and audit pages.",
	order: 2,
}
