import { Command, Component, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { accepted, Outcome, pending, refused } from "../../../../../domain/Outcome.ts"
import { SkillLibrary, skillRequest } from "../../../../../kit/Skills.ts"
import { sx } from "../../../../../Sx.ts"
import { space } from "../../../../../tokens.stylex.ts"
import { frame, PageBar } from "../../../../shared/Frame.ts"
import { Bot, SkillsTag } from "../../../domain/Bot.ts"
import { ListSkills } from "../../../queries/ListSkills.ts"
import { botHref } from "../../../routes.ts"
import { Bots, BotsLive, type SkillChange } from "../../../services/Bots.ts"

// `/bots/:bot/skills`: the playbooks a bot follows. Write and edit them, turn each on or off for the
// bot, make one the default, accept or decline a skill the bot drafted, and delete one.

export const SkillsPageMessage = UiSchema.TaggedEnum({
	RequestedSkillChange: {
		request: Schema.String,
		action: Schema.Literals(["Save", "Enable", "Default", "Accept", "Decline", "Delete"]),
		skill: Schema.NullOr(Schema.String),
		name: Schema.optional(Schema.String),
		description: Schema.optional(Schema.String),
		body: Schema.optional(Schema.String),
		on: Schema.optional(Schema.Boolean),
	},
	SucceededChangeSkill: { request: Schema.String },
	FailedChangeSkill: { request: Schema.String, reason: Schema.String },
})
type RequestedSkillChange = Extract<typeof SkillsPageMessage.Type, { readonly _tag: "RequestedSkillChange" }>

const changeOf = (m: Omit<RequestedSkillChange, "_tag" | "request">): SkillChange => {
	switch (m.action) {
		case "Save": return { _tag: "Save", skill: m.skill, name: m.name ?? "", description: m.description ?? "", body: m.body ?? "" }
		case "Enable":
		case "Default": return { _tag: m.action, skill: m.skill ?? "", on: m.on === true }
		default: return { _tag: m.action, skill: m.skill ?? "" }
	}
}

export class ChangeSkill extends Command.Service<ChangeSkill>()("bot-console/ChangeSkill", {
	args: {
		bot: Schema.String, request: Schema.String, action: Schema.Literals(["Save", "Enable", "Default", "Accept", "Decline", "Delete"]),
		skill: Schema.NullOr(Schema.String), name: Schema.optional(Schema.String), description: Schema.optional(Schema.String),
		body: Schema.optional(Schema.String), on: Schema.optional(Schema.Boolean),
	},
	success: SkillsPageMessage,
	invalidates: () => [SkillsTag],
}) {
	static readonly layer = this.toLayer(Bots.useSync((bots) => ({ bot, request, ...change }) =>
		bots.changeSkill(bot, changeOf(change)).pipe(Effect.match({
			onSuccess: () => SkillsPageMessage.SucceededChangeSkill({ request }),
			onFailure: ({ reason }) => SkillsPageMessage.FailedChangeSkill({ request, reason }),
		}))))
}

const styles = stylex.create({
	body: { width: "100%", maxWidth: 880, marginInline: "auto", boxSizing: "border-box", paddingBlock: space.xl,
		paddingInline: { default: space.xl, "@container (max-width: 640px)": space.lg } },
})

export const SkillsPageNoDeps = Html.component({
	name: "SkillsPage",
	props: Schema.Struct({ bot: Bot }),
	model: Schema.Struct({ outcome: Schema.NullOr(Outcome) }),
	message: SkillsPageMessage,
	queries: { skills: { query: ListSkills, args: ({ props }) => ({ bot: props.bot.id }) } },
	restore: () => ({ outcome: null }),
}).make({
	init: () => ({ outcome: null }),
	update: {
		RequestedSkillChange: ($, { request, ...change }) => $.evolve({ outcome: pending(request) })
			.run(ChangeSkill.make({ bot: $.props.bot.id, request, ...change }).pipe(Command.afterRefetch("3 seconds"))),
		SucceededChangeSkill: ($, { request }) => $.evolve({ outcome: accepted(request) }),
		FailedChangeSkill: ($, { request, reason }) => $.evolve({ outcome: refused(request, reason) }),
	},
	view: (h, model) => {
		const { bot } = h.props
		const result = h.queries.skills
		const ask = (action: RequestedSkillChange["action"], skill: string | null, extra: Partial<Omit<RequestedSkillChange, "_tag" | "request" | "action" | "skill">> = {}) =>
			SkillsPageMessage.RequestedSkillChange({ request: action === "Save" || skill === null ? "save" : skillRequest(action.toLowerCase(), skill), action, skill, ...extra })
		return h.div.attrs(sx(frame.page)).children(
			PageBar(h, { trail: [{ label: bot.name, href: botHref("Chat", bot.id) }, { label: "Skills" }] }),
			h.div.attrs(sx(frame.scroll)).children(h.div.attrs(sx(styles.body)).children(SkillLibrary(h, {
				key: bot.id,
				props: {
					id: bot.id, label: `${bot.name}'s skills`, agentId: `bot-console-skills:${bot.id}`,
					skills: AsyncResult.getOrElse(result, () => []), status: AsyncResult.isSuccess(result) ? "ready" : "loading",
					can: ["create", "edit", "delete", "enable", "default", "accept"], limit: { used: AsyncResult.getOrElse(result, () => []).length, max: 20 },
					empty: { title: `${bot.name} has no skills yet`, hint: "A skill is a playbook the bot follows when a request matches it." },
					outcome: model.outcome,
				},
				onEmit: {
					RequestedScope: () => undefined,
					RequestedSave: ({ skill, name, description, body }) => ask("Save", skill, { name, description, body }),
					RequestedEnable: ({ skill, on }) => ask("Enable", skill, { on }),
					RequestedPublish: () => undefined,
					RequestedSync: () => undefined,
					RequestedDefault: ({ skill, on }) => ask("Default", skill, { on }),
					RequestedAccept: ({ skill }) => ask("Accept", skill),
					RequestedDecline: ({ skill }) => ask("Decline", skill),
					RequestedImport: () => undefined,
					RequestedDelete: ({ skill }) => ask("Delete", skill),
				},
			}))),
		)
	},
})

export const SkillsPage = SkillsPageNoDeps.pipe(Component.provide(Layer.mergeAll(ListSkills.layer, ChangeSkill.layer).pipe(Layer.provide(BotsLive))))
