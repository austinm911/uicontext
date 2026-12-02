import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { RoutineCard } from "../../../../src/kit/Routine.ts"

const Message = UiSchema.TaggedEnum({
	PausedRoutine: { id: Schema.String },
	ResumedRoutine: { id: Schema.String },
	RescheduledRoutine: { id: Schema.String, text: Schema.String, timeZone: Schema.String },
})

export const DigestRoutine = (h: Html.H<typeof Message.Type>, state: "active" | "paused", nextRun: string | null) =>
	RoutineCard(h, {
		props: {
			id: "digest",
			title: "Post the pipeline digest",
			trigger: { kind: "schedule", text: "Every weekday at 9", parsed: "Mon–Fri 09:00" },
			state,
			nextRun,
			timeZone: "Europe/London",
			can: ["pause", "resume", "reschedule"],
		},
		onEmit: {
			RequestedPause: ({ id }) => Message.PausedRoutine({ id }),
			RequestedResume: ({ id }) => Message.ResumedRoutine({ id }),
			RequestedReschedule: ({ id, text, timeZone }) => Message.RescheduledRoutine({ id, text, timeZone }),
			RequestedTest: () => undefined,
			RequestedApprove: () => undefined,
			RequestedDecline: () => undefined,
			RequestedPreview: () => undefined,
			RequestedDelete: () => undefined,
		},
	})
