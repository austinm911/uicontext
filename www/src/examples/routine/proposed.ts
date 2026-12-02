import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { RoutineCard, RoutineState } from "../../../../src/kit/Routine.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 36rem)" } })

const Message = UiSchema.TaggedEnum({ Approved: {}, Declined: {} })

export const ProposedRoutine = Html.component({
	name: "ProposedRoutine",
	model: RoutineState,
	message: Message,
}).make({
	init: () => "proposed" as const,
	update: { Approved: () => "active" as const, Declined: () => "ended" as const },
	view: (h, state) =>
		h.div.attrs(sx(styles.frame)).children(
			RoutineCard(h, {
				props: {
					id: "triage",
					agentId: "routine-proposed",
					title: "Triage new support tickets",
					trigger: { kind: "event", text: "When a ticket arrives in the Support inbox" },
					state,
					...(state === "proposed" ? {} : { stateLabel: state === "active" ? "On" : "Declined" }),
					nextRun: null,
					timeZone: "Europe/London",
					can: state === "proposed" ? ["approve", "decline"] : [],
				},
				onEmit: {
					RequestedApprove: () => Message.Approved(),
					RequestedDecline: () => Message.Declined(),
					RequestedPause: () => undefined,
					RequestedResume: () => undefined,
					RequestedTest: () => undefined,
					RequestedPreview: () => undefined,
					RequestedReschedule: () => undefined,
					RequestedDelete: () => undefined,
				},
			}),
		),
})

export const example = {
	title: "Proposed by an agent",
	description: "An agent suggests a routine; it does nothing until a person approves it.",
	order: 1,
}
