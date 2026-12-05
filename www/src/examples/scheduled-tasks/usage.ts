import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { ScheduleDraft, type ScheduledTask, ScheduledTaskCard, ScheduleForm } from "../../../../src/kit/ScheduledTasks.ts"

const Message = UiSchema.TaggedEnum({
	ToggledPause: { id: Schema.String, paused: Schema.Boolean },
	ClickedRunNow: { id: Schema.String },
	CreatedSchedule: { draft: ScheduleDraft },
	CancelledSchedule: {},
})

// a card per scheduled task, and the form that makes one from a task the person wants again
export const Schedules = (h: Html.H<typeof Message.Type>, task: ScheduledTask, now: string) => [
	ScheduledTaskCard(h, {
		task, now,
		onPause: (paused) => Message.ToggledPause({ id: task.id, paused }),
		onRunNow: Message.ClickedRunNow({ id: task.id }),
	}),
	ScheduleForm(h, {
		props: { initial: { title: "Monthly board metrics", schedule: { repeat: "monthly", day: 1, time: "09:00" } } },
		onEmit: { RequestedSubmit: ({ draft }) => Message.CreatedSchedule({ draft }), RequestedCancel: () => Message.CancelledSchedule() },
	}),
]
