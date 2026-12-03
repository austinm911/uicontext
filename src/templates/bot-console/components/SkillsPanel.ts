import { Command, Component, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { accepted, Outcome, pending } from "../../../domain/Outcome.ts"
import { SkillLibrary, skillRequest } from "../../../kit/Skills.ts"
import { Bot } from "../domain/Bot.ts"
import { ListSkills, SkillsTag } from "../queries/ListSkills.ts"
import { Bots, BotsLive, type SkillChange } from "../services/Bots.ts"

// What a bot knows how to do, in its side panel: turn a skill on or off, accept one the bot
// wrote for itself, or remove one.

const Action = Schema.Literals(["Enable", "Accept", "Delete"])

export const SkillsPanelMessage = UiSchema.TaggedEnum({
	RequestedSkillChange: { action: Action, skill: Schema.String, on: Schema.optional(Schema.Boolean), request: Schema.String },
	CompletedChangeSkill: { request: Schema.String },
})

export class ChangeSkill extends Command.Service<ChangeSkill>()("bot-console/ChangeSkill", {
	args: { bot: Schema.String, action: Action, skill: Schema.String, on: Schema.optional(Schema.Boolean), request: Schema.String },
	success: SkillsPanelMessage,
	invalidates: () => [SkillsTag],
}) {
	static readonly layer = this.toLayer(Bots.useSync((bots) => ({ bot, action, skill, on, request }) => {
		const change: SkillChange = action === "Enable" ? { _tag: "Enable", skill, on: on === true } : { _tag: action, skill }
		return bots.changeSkill(bot, change).pipe(Effect.as(SkillsPanelMessage.CompletedChangeSkill({ request })))
	}))
}

export const SkillsPanelNoDeps = Html.component({
	name: "SkillsPanel",
	props: Schema.Struct({ bot: Bot }),
	model: Schema.Struct({ outcome: Schema.NullOr(Outcome) }),
	message: SkillsPanelMessage,
	queries: { skills: { query: ListSkills, args: ({ props }) => ({ bot: props.bot.id }) } },
	restore: () => ({ outcome: null }),
}).make({
	init: () => ({ outcome: null }),
	update: {
		RequestedSkillChange: ($, { request, ...change }) => $.evolve({ outcome: pending(request) })
			.run(ChangeSkill.make({ bot: $.props.bot.id, request, ...change })),
		CompletedChangeSkill: ($, { request }) => $.evolve({ outcome: accepted(request) }),
	},
	view: (h, model) => {
		const { bot } = h.props
		const result = h.queries.skills
		const ask = (action: typeof Action.Type, skill: string, on?: boolean) =>
			SkillsPanelMessage.RequestedSkillChange({ action, skill, request: skillRequest(action.toLowerCase(), skill), ...(on === undefined ? {} : { on }) })
		return SkillLibrary(h, {
			key: bot.id,
			props: {
				id: bot.id, label: "Skills", agentId: `bot-console-skills:${bot.id}`,
				skills: AsyncResult.getOrElse(result, () => []), status: AsyncResult.isSuccess(result) ? "ready" : "loading",
				can: ["enable", "accept", "delete"],
				empty: { title: "No skills yet", hint: `Show ${bot.name} how you do something once, and it saves the steps as a skill.` },
				outcome: model.outcome,
			},
			onEmit: {
				RequestedScope: () => undefined,
				RequestedSave: () => undefined,
				RequestedEnable: ({ skill, on }) => ask("Enable", skill, on),
				RequestedPublish: () => undefined,
				RequestedSync: () => undefined,
				RequestedDefault: () => undefined,
				RequestedAccept: ({ skill }) => ask("Accept", skill),
				RequestedDecline: ({ skill }) => ask("Delete", skill),
				RequestedImport: () => undefined,
				RequestedDelete: ({ skill }) => ask("Delete", skill),
			},
		})
	},
})

export const SkillsPanel = SkillsPanelNoDeps.pipe(Component.provide(Layer.mergeAll(ListSkills.layer, ChangeSkill.layer).pipe(Layer.provide(BotsLive))))
