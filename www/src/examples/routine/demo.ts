import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { RoutineCard, RoutineList, RoutineState } from "../../../../src/kit/Routine.ts"
import { sx } from "../../../../src/Sx.ts"
import { previewOf } from "./schedule.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 36rem)" } })

const Message = UiSchema.TaggedEnum({
	Paused: { id: Schema.String },
	Resumed: { id: Schema.String },
	Previewed: { id: Schema.String, text: Schema.String, timeZone: Schema.String, request: Schema.String },
	Rescheduled: { id: Schema.String, text: Schema.String, timeZone: Schema.String },
	Deleted: { id: Schema.String },
})

const Routine = Schema.Struct({ id: Schema.String, title: Schema.String, state: RoutineState, text: Schema.String, timeZone: Schema.String })
const zones = ["Europe/London", "America/New_York", "Asia/Tokyo"]

export const TeamRoutines = Html.component({
	name: "TeamRoutines",
	model: Schema.Struct({
		routines: Schema.Array(Routine),
		preview: Schema.NullOr(Schema.Struct({ id: Schema.String, text: Schema.String, timeZone: Schema.String, request: Schema.String })),
	}),
	message: Message,
}).make({
	init: () => ({
		routines: [
			{ id: "digest", title: "Post the pipeline digest", state: "active", text: "Every weekday at 9", timeZone: "Europe/London" },
			{ id: "sync", title: "Sync the sales sheet", state: "paused", text: "Every 2 hours", timeZone: "America/New_York" },
		],
		preview: null,
	}),
	update: {
		Paused: ($, { id }) => $.evolve({ routines: (rs) => rs.map((r) => (r.id === id ? { ...r, state: "paused" as const } : r)) }),
		Resumed: ($, { id }) => $.evolve({ routines: (rs) => rs.map((r) => (r.id === id ? { ...r, state: "active" as const } : r)) }),
		Previewed: ($, preview) => $.evolve({ preview }),
		Rescheduled: ($, { id, text, timeZone }) => $.evolve({ routines: (rs) => rs.map((r) => (r.id === id ? { ...r, text, timeZone } : r)), preview: null }),
		Deleted: ($, { id }) => $.evolve({ routines: (rs) => rs.filter((r) => r.id !== id) }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			RoutineList(h, {
				status: "ready",
				empty: { title: "No routines yet", hint: "Schedule a workflow to run on its own." },
				children: model.routines.map((r) => {
					const parsed = previewOf(r.text, r.timeZone)
					const pending = model.preview?.id === r.id ? model.preview : null
					return RoutineCard(h, {
						key: r.id,
						props: {
							id: r.id,
							agentId: `routine-demo-${r.id}`,
							title: r.title,
							trigger: { kind: "schedule", text: r.text, ...(parsed.parsed === undefined ? {} : { parsed: parsed.parsed }) },
							state: r.state,
							...(r.state === "paused" ? { pausedReason: "Paused after 3 failures in a row." } : {}),
							nextRun: r.state === "active" ? (parsed.nextRuns[0] ?? null) : null,
							timeZone: r.timeZone,
							timeZones: zones,
							lastResults: r.id === "digest"
								? [
									{ id: "d3", at: "2026-11-30T09:00:00Z", status: "succeeded" },
									{ id: "d2", at: "2026-11-27T09:00:00Z", status: "failed", reason: "The chat account’s sign-in expired" },
									{ id: "d1", at: "2026-11-26T09:00:00Z", status: "succeeded" },
								]
								: [],
							can: ["pause", "resume", "test", "reschedule", "delete"],
							requirePreview: true,
							...(pending === null ? {} : { preview: { ...previewOf(pending.text, pending.timeZone), request: pending.request } }),
						},
						onEmit: {
							RequestedPause: ({ id }) => Message.Paused({ id }),
							RequestedResume: ({ id }) => Message.Resumed({ id }),
							RequestedTest: () => undefined,
							RequestedApprove: () => undefined,
							RequestedDecline: () => undefined,
							RequestedPreview: ({ id, text, timeZone, request }) => (request === undefined ? undefined : Message.Previewed({ id, text, timeZone, request })),
							RequestedReschedule: ({ id, text, timeZone }) => Message.Rescheduled({ id, text, timeZone }),
							RequestedDelete: ({ id }) => Message.Deleted({ id }),
						},
					})
				}),
			}),
		),
})

export const example = {
	title: "Schedules",
	description: "Pause, resume, or edit a schedule in plain words: the app reads it back with the next runs before Save turns on.",
}
