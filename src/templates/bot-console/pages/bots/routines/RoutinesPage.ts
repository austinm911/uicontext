import { Command, Component, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { accepted, Outcome, pending, refused } from "../../../../../domain/Outcome.ts"
import { RoutineCard, RoutineList } from "../../../../../kit/Routine.ts"
import { sx } from "../../../../../Sx.ts"
import { color, font, space } from "../../../../../tokens.stylex.ts"
import { frame, PageBar } from "../../../../shared/Frame.ts"
import { Bot, RoutinesTag, timeZone } from "../../../domain/Bot.ts"
import { ListRoutines } from "../../../queries/ListRoutines.ts"
import { botHref } from "../../../routes.ts"
import { Bots, BotsLive } from "../../../services/Bots.ts"

// `/bots/:bot/routines`: what a bot does without being asked, on a schedule or when something
// happens. Pause and resume each one, run it now, read its last results, approve one the bot
// proposed, and end one.

const RoutineAction = Schema.Literals(["pause", "resume", "test", "approve", "decline", "delete"])

export const RoutinesPageMessage = UiSchema.TaggedEnum({
	RequestedRoutine: { routine: Schema.String, action: RoutineAction },
	SucceededChangeRoutine: { routine: Schema.String, action: Schema.String },
	FailedChangeRoutine: { routine: Schema.String, action: Schema.String, reason: Schema.String },
})

export class ChangeRoutine extends Command.Service<ChangeRoutine>()("bot-console/ChangeRoutine", {
	args: { bot: Schema.String, routine: Schema.String, action: RoutineAction },
	success: RoutinesPageMessage,
	invalidates: () => [RoutinesTag],
}) {
	static readonly layer = this.toLayer(Bots.useSync((bots) => ({ bot, routine, action }) =>
		bots.changeRoutine(bot, routine, action).pipe(Effect.match({
			onSuccess: () => RoutinesPageMessage.SucceededChangeRoutine({ routine, action }),
			onFailure: ({ reason }) => RoutinesPageMessage.FailedChangeRoutine({ routine, action, reason }),
		}))))
}

const styles = stylex.create({
	body: { display: "flex", flexDirection: "column", gap: space.lg, width: "100%", maxWidth: 880, marginInline: "auto", boxSizing: "border-box",
		paddingBlock: space.xl, paddingInline: { default: space.xl, "@container (max-width: 640px)": space.lg } },
	lead: { margin: 0, color: color.muted, fontSize: font.sm, lineHeight: 1.55 },
})

export const RoutinesPageNoDeps = Html.component({
	name: "RoutinesPage",
	props: Schema.Struct({ bot: Bot }),
	model: Schema.Struct({ outcomes: Schema.Record(Schema.String, Outcome) }),
	message: RoutinesPageMessage,
	queries: { routines: { query: ListRoutines, args: ({ props }) => ({ bot: props.bot.id }) } },
	restore: () => ({ outcomes: {} }),
}).make({
	init: () => ({ outcomes: {} }),
	update: {
		RequestedRoutine: ($, { routine, action }) => $.evolve({ outcomes: (all) => ({ ...all, [routine]: pending(action) }) })
			.run(ChangeRoutine.make({ bot: $.props.bot.id, routine, action }).pipe(Command.afterRefetch("3 seconds"))),
		SucceededChangeRoutine: ($, { routine, action }) => $.evolve({ outcomes: (all) => ({ ...all, [routine]: accepted(action) }) }),
		FailedChangeRoutine: ($, { routine, action, reason }) => $.evolve({ outcomes: (all) => ({ ...all, [routine]: refused(action, reason) }) }),
	},
	view: (h, model) => {
		const { bot } = h.props
		const result = h.queries.routines
		const routines = AsyncResult.getOrElse(result, () => [])
		const ask = (routine: string, action: typeof RoutineAction.Type) => RoutinesPageMessage.RequestedRoutine({ routine, action })
		return h.div.attrs(sx(frame.page)).children(
			PageBar(h, { trail: [{ label: bot.name, href: botHref("Chat", bot.id) }, { label: "Routines" }] }),
			h.div.attrs(sx(frame.scroll)).children(h.div.attrs(sx(styles.body)).children(
				h.p.attrs(sx(styles.lead)).children(`What ${bot.name} does on its own. Ask it in the chat to set one up: “every Monday, summarize…”.`),
				RoutineList(h, {
					status: AsyncResult.isSuccess(result) ? "ready" : "loading",
					label: `${bot.name}'s routines`,
					empty: { title: `${bot.name} has no routines yet`, hint: "Ask it to do something on a schedule, and it proposes one here." },
					children: routines.map((routine) => RoutineCard(h, {
						key: routine.id,
						props: {
							id: routine.id, title: routine.title, trigger: routine.trigger, state: routine.state, nextRun: routine.nextRun,
							lastResults: routine.lastResults, timeZone, locale: "en-US", agentId: `bot-console-routine:${bot.id}:${routine.id}`,
							can: ["pause", "resume", "test", "delete", "approve", "decline"], labels: { test: "Run now", delete: "End routine" },
							outcome: model.outcomes[routine.id] ?? null,
						},
						onEmit: {
							RequestedPause: () => ask(routine.id, "pause"),
							RequestedResume: () => ask(routine.id, "resume"),
							RequestedTest: () => ask(routine.id, "test"),
							RequestedApprove: () => ask(routine.id, "approve"),
							RequestedDecline: () => ask(routine.id, "decline"),
							RequestedDelete: () => ask(routine.id, "delete"),
							RequestedPreview: () => undefined,
							RequestedReschedule: () => undefined,
						},
					})),
				}),
			)),
		)
	},
})

export const RoutinesPage = RoutinesPageNoDeps.pipe(Component.provide(Layer.mergeAll(ListRoutines.layer, ChangeRoutine.layer).pipe(Layer.provide(BotsLive))))
