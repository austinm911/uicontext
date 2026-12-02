import { Command, Component, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { accepted, Outcome, pending } from "../../../domain/Outcome.ts"
import { SkillLibrary, skillRequest } from "../../../kit/Skills.ts"
import { Agent } from "../domain/Agent.ts"
import { ListSkills, SkillsTag } from "../queries/ListSkills.ts"
import { Agents, AgentsLive, type SkillChange } from "../services/Agents.ts"

// What an agent knows how to do, in its side panel: turn a skill on or off, accept one the agent
// wrote for itself, or remove one.

const Action = Schema.Literals(["Enable", "Accept", "Delete"])

export const SkillsPanelMessage = UiSchema.TaggedEnum({
	RequestedSkillChange: { action: Action, skill: Schema.String, on: Schema.optional(Schema.Boolean), request: Schema.String },
	CompletedChangeSkill: { request: Schema.String },
})

export class ChangeSkill extends Command.Service<ChangeSkill>()("bot-console/ChangeSkill", {
	args: { agent: Schema.String, action: Action, skill: Schema.String, on: Schema.optional(Schema.Boolean), request: Schema.String },
	success: SkillsPanelMessage,
	invalidates: () => [SkillsTag],
}) {
	static readonly layer = this.toLayer(Agents.useSync((agents) => ({ agent, action, skill, on, request }) => {
		const change: SkillChange = action === "Enable" ? { _tag: "Enable", skill, on: on === true } : { _tag: action, skill }
		return agents.changeSkill(agent, change).pipe(Effect.as(SkillsPanelMessage.CompletedChangeSkill({ request })))
	}))
}

export const SkillsPanelNoDeps = Html.component({
	name: "SkillsPanel",
	props: Schema.Struct({ agent: Agent }),
	model: Schema.Struct({ outcome: Schema.NullOr(Outcome) }),
	message: SkillsPanelMessage,
	queries: { skills: { query: ListSkills, args: ({ props }) => ({ agent: props.agent.id }) } },
	restore: () => ({ outcome: null }),
}).make({
	init: () => ({ outcome: null }),
	update: {
		RequestedSkillChange: ($, { request, ...change }) => $.evolve({ outcome: pending(request) })
			.run(ChangeSkill.make({ agent: $.props.agent.id, request, ...change })),
		CompletedChangeSkill: ($, { request }) => $.evolve({ outcome: accepted(request) }),
	},
	view: (h, model) => {
		const { agent } = h.props
		const result = h.queries.skills
		const ask = (action: typeof Action.Type, skill: string, on?: boolean) =>
			SkillsPanelMessage.RequestedSkillChange({ action, skill, request: skillRequest(action.toLowerCase(), skill), ...(on === undefined ? {} : { on }) })
		return SkillLibrary(h, {
			key: agent.id,
			props: {
				id: agent.id, label: "Skills", agentId: `bot-console-skills:${agent.id}`,
				skills: AsyncResult.getOrElse(result, () => []), status: AsyncResult.isSuccess(result) ? "ready" : "loading",
				can: ["enable", "accept", "delete"],
				empty: { title: "No skills yet", hint: `Show ${agent.name} how you do something once, and it saves the steps as a skill.` },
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

export const SkillsPanel = SkillsPanelNoDeps.pipe(Component.provide(Layer.mergeAll(ListSkills.layer, ChangeSkill.layer).pipe(Layer.provide(AgentsLive))))
