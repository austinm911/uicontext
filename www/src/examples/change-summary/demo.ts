import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { type ChangedFileStat, ChangeSummary } from "../../../../src/kit/ChangeSummary.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "What a turn changed",
	description: "The most-changed files first, the rest behind +N more. Press a file or Review; the line under the card says what was asked for.",
}

const files: ReadonlyArray<ChangedFileStat> = [
	{ path: "app/src/api/reports.ts", additions: 126, deletions: 43 },
	{ path: "app/src/pages/reports/index.tsx", additions: 184, deletions: 76, unseen: true },
	{ path: "app/src/pages/reports/EmptyState.tsx", additions: 38, deletions: 0, status: "added" },
	{ path: "app/src/hooks/useReport.ts", additions: 22, deletions: 9 },
	{ path: "app/src/pages/reports/Chart.tsx", additions: 11, deletions: 14 },
	{ path: "app/src/legacy/reportsV1.ts", additions: 0, deletions: 141, status: "removed" },
]

const Message = UiSchema.TaggedEnum({ ReviewedChanges: {}, OpenedChangesFile: { path: Schema.String } })

const styles = stylex.create({
	frame: { display: "grid", gap: space.md, inlineSize: "min(100%, 34rem)" },
	said: { margin: 0, fontSize: font.sm, color: color.muted },
})

export const TurnChanges = Html.component({
	name: "TurnChanges",
	model: Schema.Struct({ said: Schema.String }),
	message: Message,
}).make({
	init: () => ({ said: "Nothing opened yet." }),
	update: {
		ReviewedChanges: ($) => $.evolve({ said: "Opened the whole change for review." }),
		OpenedChangesFile: ($, { path }) => $.evolve({ said: `Opened ${path}.` }),
	},
	view: (h, model) => h.div.attrs(sx(styles.frame)).children(
		ChangeSummary(h, {
			props: { id: "turn-4", files },
			onEmit: { RequestedReview: () => Message.ReviewedChanges(), RequestedOpen: ({ path }) => Message.OpenedChangesFile({ path }) },
		}),
		h.p.attrs({ role: "status", ...sx(styles.said) }).children(model.said),
	),
})
