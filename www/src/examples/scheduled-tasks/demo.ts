import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { ScheduledTask, ScheduledTaskCard } from "../../../../src/kit/ScheduledTasks.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "Scheduled tasks",
	description: "What each does and when, in plain words, with when it last ran and runs next. Pause one with its switch, or delete it.",
	order: 1,
	stage: "fill",
}

const now = "2026-12-03T15:10:00.000Z"

const tasks: ReadonlyArray<ScheduledTask> = [
	{ id: "triage", title: "Morning inbox triage", instruction: "Every weekday morning, read new mail and DMs, answer what's simple, and list what needs me.",
		schedule: { repeat: "weekdays", time: "07:30" }, paused: false, lastRun: "2026-12-03T14:34:00.000Z" },
	{ id: "pipeline", title: "Weekly pipeline review", instruction: "Every Monday, refresh the pipeline sheet, say what moved and why, and flag deals at risk.",
		schedule: { repeat: "weekly", time: "08:00", day: 1 }, paused: false, lastRun: "2026-11-30T13:00:00.000Z" },
	{ id: "prices", title: "Vendor price watch", instruction: "Every Friday, check our main vendors' pricing pages and tell me if anything changed.",
		schedule: { repeat: "weekly", time: "16:00", day: 5 }, paused: true },
]

const Message = UiSchema.TaggedEnum({ ToggledPause: { id: Schema.String, paused: Schema.Boolean }, ClickedDelete: { id: Schema.String } })

const styles = stylex.create({ list: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 20rem), 1fr))", gap: space.lg, width: "100%", margin: 0, padding: 0, listStyle: "none" } })

export const Scheduled = Html.component({
	name: "ScheduledTasksExample",
	model: Schema.Struct({ tasks: Schema.Array(ScheduledTask) }),
	message: Message,
}).make({
	init: () => ({ tasks }),
	update: {
		ToggledPause: ($, { id, paused }) => $.evolve({ tasks: (all) => all.map((t) => (t.id === id ? { ...t, paused } : t)) }),
		ClickedDelete: ($, { id }) => $.evolve({ tasks: (all) => all.filter((t) => t.id !== id) }),
	},
	view: (h, model) => h.ul.attrs({ "aria-label": "Scheduled tasks", ...sx(styles.list) }).children(model.tasks.map((task) => h.li.key(task.id).children(ScheduledTaskCard(h, {
		task, now, timeZone: "America/New_York", locale: "en-US",
		onPause: (paused) => Message.ToggledPause({ id: task.id, paused }),
		onDelete: Message.ClickedDelete({ id: task.id }),
	})))),
})
