import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { ScheduleDraft, ScheduleForm, scheduleSentence } from "../../../../src/ScheduledTasks.ts"
import { sx, liveRegion } from "../../../../src/Sx.ts"
import { color, font } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "Make a scheduled task",
	description: "Name it, say what to do, pick how often. The schedule reads back as a sentence while you choose; empty fields say what they need on Schedule.",
	order: 6,
}

const Message = UiSchema.TaggedEnum({ Submitted: { draft: ScheduleDraft }, Cancelled: {} })

const styles = stylex.create({
	frame: { width: "min(100%, 30rem)" },
	done: { margin: 0, color: color.muted, fontSize: font.sm },
})

export const NewSchedule = Html.component({
	name: "ScheduleFormExample",
	model: Schema.Struct({ saved: Schema.NullOr(Schema.String), round: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ saved: null, round: 0 }),
	update: {
		Submitted: ($, { draft }) => $.evolve({ saved: `Scheduled “${draft.title}”: ${scheduleSentence(draft.schedule)}.`, round: (n) => n + 1 }),
		Cancelled: ($) => $.evolve({ saved: null, round: (n) => n + 1 }),
	},
	view: (h, model) => h.div.attrs(sx(styles.frame)).children(
		ScheduleForm(h, {
			key: `form-${model.round}`,
			props: { initial: { title: "Weekly pipeline review" }, timeZone: "America/New_York", today: "2026-12-03" },
			onEmit: { RequestedSubmit: ({ draft }) => Message.Submitted({ draft }), RequestedCancel: () => Message.Cancelled() },
		}),
		h.p.attrs({ role: "status", ...sx(liveRegion.quiet, styles.done) }).children(model.saved !== null ? model.saved : null),
	),
})
