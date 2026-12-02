import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { accepted, Outcome, pending, refused } from "../../../../src/domain/Outcome.ts"
import { RoutineResult } from "../../../../src/kit/Routine.ts"
import { RoutineEditor } from "../../../../src/kit/RoutineEditor.ts"
import { sx } from "../../../../src/Sx.ts"

export const example = {
	title: "Routine detail",
	description: "Turn it on or off, edit what it does and when, then Save or press ⌘S. A schedule without a time is refused with the reason. Test run adds to the history.",
	order: 4,
}

const Draft = Schema.Struct({ name: Schema.String, instruction: Schema.String, schedules: Schema.Array(Schema.String) })

const Message = UiSchema.TaggedEnum({
	RequestedSave: { draft: Draft },
	RequestedActive: { active: Schema.Boolean },
	RequestedTestRun: {},
	RequestedDelete: {},
	CompletedSave: { draft: Draft },
	CompletedTestRun: { at: Schema.String },
})

// Stand in for the server: it saves after a moment, and a test run takes a little longer.
const Save = Command.make("SaveSampleRoutine", { args: { draft: Draft } }, ({ draft }) =>
	Effect.sleep("400 millis").pipe(Effect.as(Message.CompletedSave({ draft }))))
const TestRun = Command.make("TestSampleRoutine", {}, () =>
	Effect.sleep("900 millis").pipe(Effect.andThen(Effect.sync(() => Message.CompletedTestRun({ at: new Date().toISOString() })))))

const styles = stylex.create({ panel: { width: "min(100%, 22rem)" } })

const hasTime = (schedule: string) => /\d/u.test(schedule)

export const DailyBriefing = Html.component({
	name: "DailyBriefing",
	model: Schema.Struct({ routine: Draft, active: Schema.Boolean, runs: Schema.Array(RoutineResult), outcome: Schema.NullOr(Outcome), now: Schema.String }),
	message: Message,
}).make({
	init: () => ({
		routine: { name: "Morning briefing", instruction: "Check every agent's status, my calendar and my inbox. Send me five lines: what changed, what needs me today, and anything at risk.", schedules: ["Every day at 8:00 AM"] },
		active: true,
		runs: [{ id: "r1", at: "2026-11-30T13:00:00.000Z", status: "succeeded" }, { id: "r0", at: "2026-11-29T13:00:00.000Z", status: "succeeded" }],
		outcome: null,
		now: "2026-11-30T15:00:00.000Z",
	}),
	update: {
		RequestedSave: ($, { draft }) => {
			const bad = draft.schedules.find((s) => !hasTime(s))
			return bad !== undefined
				? $.evolve({ outcome: refused("save", `“${bad}” needs a time, like “Every weekday at 9:00 AM”.`) })
				: $.evolve({ outcome: pending("save") }).run(Save.make({ draft }))
		},
		CompletedSave: ($, { draft }) => $.evolve({ routine: draft, outcome: accepted("save") }),
		RequestedActive: ($, { active }) => $.evolve({ active }),
		RequestedTestRun: ($) => $.evolve({ outcome: pending("test") }).run(TestRun.make({})),
		CompletedTestRun: ($, { at }) => $.evolve({ outcome: accepted("test"), now: at, runs: (runs) => [{ id: `r${runs.length}`, at, status: "succeeded" }, ...runs] }),
		RequestedDelete: ($) => $.model,
	},
	view: (h, model) => h.div.attrs(sx(styles.panel)).children(RoutineEditor(h, {
		props: {
			id: "briefing", ...model.routine, active: model.active, runs: model.runs, now: model.now, timeZone: "America/New_York", locale: "en-US",
			can: ["edit", "toggle", "test"], outcome: model.outcome, agentId: "routine-editor-demo",
		},
		onEmit: {
			RequestedSave: ({ name, instruction, schedules }) => Message.RequestedSave({ draft: { name, instruction, schedules } }),
			RequestedActive: ({ active }) => Message.RequestedActive({ active }),
			RequestedTestRun: () => Message.RequestedTestRun(),
			RequestedDelete: () => Message.RequestedDelete(),
		},
	})),
})
