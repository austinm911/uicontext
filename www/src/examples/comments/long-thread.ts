import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { Comment } from "../../../../src/kit/Comments.ts"
import { Comments } from "../../../../src/kit/Comments.ts"
import { sx } from "../../../../src/Sx.ts"
import { ada, ben, members, mira, now, scout } from "../_shared/team.ts"

// A week-long debate on one issue: the first comment and the last three show, the rest fold.

const styles = stylex.create({ frame: { inlineSize: "min(100%, 36rem)" } })

const lines: ReadonlyArray<readonly [typeof ada, string]> = [
	[ben, "Proposal: drop the nightly export and stream changes to the warehouse instead."],
	[mira, "The finance team reads the nightly file every morning. What replaces it for them?"],
	[ben, "A saved view in the warehouse with the same columns."],
	[ada, "They'll need training. Can we keep the file for one more quarter?"],
	[scout, "The file took **41 minutes** last night and failed twice this month."],
	[mira, "Then it has to go. I'll set up time with finance."],
	[ben, "Draft of the saved view is linked in the spec."],
	[ada, "Looks right. One column is missing: the cost center."],
	[ben, "Added. Anything else before we announce it?"],
	[mira, "Finance is on board if we keep the file until January 15."],
	[ada, "Agreed. I'll write the announcement."],
]

const comments: ReadonlyArray<Comment> = lines.map(([actor, body], i) => ({
	id: `l${i}`,
	actor,
	body,
	at: new Date(Date.parse("2026-11-24T09:00:00Z") + i * 14 * 3600 * 1000).toISOString(),
	...(actor.id === ada.id ? { mine: true } : {}),
}))

export const LongThread = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		Comments(h, {
			props: {
				label: "Comments on DATA-77",
				agentId: "comments-long",
				threads: [{ id: "debate", comments }],
				me: ada,
				mentionables: members,
				newThread: false,
				now,
			},
			onEmit: {
				RequestedPost: () => undefined,
				RequestedEdit: () => undefined,
				RequestedDelete: () => undefined,
				RequestedResolve: () => undefined,
				RequestedReaction: () => undefined,
				RequestedStop: () => undefined,
			},
		}),
	)

export const example = {
	title: "A long thread",
	description: "Past `fold` comments (6 by default), the middle replies fold behind one button.",
	order: 2,
}
