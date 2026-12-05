import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { Summary, SummaryStatus } from "../../../../src/kit/Summary.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { sources, summary } from "./incident.ts"

const styles = stylex.create({
	column: { display: "grid", gap: space.lg, inlineSize: "min(100%, 34rem)" },
})

const Message = UiSchema.TaggedEnum({
	RequestedThreadSummary: {},
	RequestedMeetingSummary: {},
	CompletedThreadRun: {},
	CompletedMeetingRun: { attempt: Schema.Number },
})

// stand-ins for the model: the thread summary takes a second; the meeting summary fails once
const RunThread = Command.make("Example.RunThread", {}, () =>
	Effect.sleep("1 second").pipe(Effect.as(Message.CompletedThreadRun())),
)
const RunMeeting = Command.make("Example.RunMeeting", { args: { attempt: Schema.Number } }, ({ attempt }) =>
	Effect.sleep("1 second").pipe(Effect.as(Message.CompletedMeetingRun({ attempt }))),
)

const meeting =
	"The team agreed to ship the 3-D Secure fix on Thursday behind a flag [1], and to page the payments on-call for any EU decline spike [2]."

export const SummaryRecovery = Html.component({
	name: "SummaryRecovery",
	model: Schema.Struct({ thread: SummaryStatus, stale: Schema.Boolean, meeting: SummaryStatus, attempts: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ thread: "succeeded", stale: true, meeting: "failed", attempts: 1 }),
	update: {
		RequestedThreadSummary: ($) => $.evolve({ thread: "waiting" }).run(RunThread.make()),
		CompletedThreadRun: ($) => $.evolve({ thread: "succeeded", stale: false }),
		RequestedMeetingSummary: ($) =>
			$.evolve({ meeting: "waiting", attempts: (n) => n + 1 }).run(RunMeeting.make({ attempt: $.model.attempts + 1 })),
		CompletedMeetingRun: ($) => $.evolve({ meeting: "succeeded" }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.column)).children(
			Summary(h, {
				key: "thread",
				props: {
					id: "pay-412",
					agentId: "summary-stale",
					title: "Thread summary",
					status: model.thread,
					text: summary,
					sources,
					stale: model.stale,
					staleReason: "6 new comments since it was written",
					generatedAt: model.stale ? "2026-12-01T07:10:00Z" : "2026-12-01T12:00:00Z",
					now: "2026-12-01T12:00:00Z",
				},
				onEmit: {
					RequestedGenerate: () => undefined,
					RequestedRegenerate: () => Message.RequestedThreadSummary(),
					RequestedStop: () => undefined,
					RequestedOpenSource: () => undefined,
				},
			}),
			Summary(h, {
				key: "meeting",
				props: {
					id: "standup-1201",
					agentId: "summary-failed",
					title: "Meeting summary",
					status: model.meeting,
					text: model.meeting === "succeeded" ? meeting : "",
					sources:
						model.meeting === "succeeded"
							? [
									{ id: "m1", label: "1", title: "Transcript, 09:14", source: "Payments standup", kind: "file", href: "#t-0914" },
									{ id: "m2", label: "2", title: "Transcript, 09:21", source: "Payments standup", kind: "file", href: "#t-0921" },
								]
							: [],
					notice: "The transcript service didn't answer. Try again in a moment.",
					// no Stop: the transcript service runs to the end
					can: ["regenerate"],
				},
				onEmit: {
					RequestedGenerate: () => undefined,
					RequestedRegenerate: () => Message.RequestedMeetingSummary(),
					RequestedStop: () => undefined,
					RequestedOpenSource: () => undefined,
				},
			}),
		),
})

export const example = {
	title: "Out of date, and failed",
	description: "A summary whose thread moved on says why and offers Regenerate. A failed one says what happened, with Try again.",
	order: 2,
}
