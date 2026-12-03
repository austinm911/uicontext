import { Command, Component, Router, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema } from "effect"
import { Outcome, pending, refused } from "../../../../domain/Outcome.ts"
import { AgentCreate } from "../../../../kit/AgentCreate.ts"
import { Persona } from "../../../../kit/Persona.ts"
import { sx } from "../../../../Sx.ts"
import { color, font, motion, radius, space } from "../../../../tokens.stylex.ts"
import { TemplateIcon } from "../../../shared/Frame.ts"
import { BotConsoleRoute, homeHref } from "../../routes.ts"
import { Agents, AgentsLive } from "../../services/Agents.ts"
import { suggestions } from "../../services/seed.ts"

// `/new`: make an agent. Pick its face, name it, and get started; or start from a suggestion, whose
// job becomes the agent's first message. The new agent opens straight into its conversation.

export const NewAgentPageMessage = UiSchema.TaggedEnum({
	SubmittedAgentCreate: { name: Schema.String, persona: Persona, job: Schema.optional(Schema.String) },
	SucceededCreateAgent: { agent: Schema.String },
	FailedCreateAgent: { reason: Schema.String },
})

export class CreateAgent extends Command.Service<CreateAgent>()("bot-console/CreateAgent", {
	args: { name: Schema.String, persona: Persona, job: Schema.optional(Schema.String) },
	success: NewAgentPageMessage,
}) {
	static readonly layer = this.toLayer(Agents.useSync((agents) => (agent) =>
		agents.create(agent).pipe(Effect.match({
			onSuccess: ({ id }) => NewAgentPageMessage.SucceededCreateAgent({ agent: id }),
			onFailure: ({ reason }) => NewAgentPageMessage.FailedCreateAgent({ reason }),
		}))))
}

const styles = stylex.create({
	root: { containerType: "inline-size", display: "flex", flexDirection: "column", flexGrow: 1, minWidth: 0, minHeight: 0, backgroundColor: color.panel },
	head: { display: "flex", alignItems: "center", gap: space.sm, flexShrink: 0, minHeight: 52, paddingInline: space.lg,
		borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	title: { margin: 0, fontSize: font.base, fontWeight: 600 },
	back: {
		display: { default: "none", "@container (max-width: 639px)": "grid" }, placeItems: "center", width: 40, height: 40, borderRadius: radius.md,
		color: color.muted, outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		transitionProperty: "transform", transitionDuration: motion.fast, transform: { default: "none", ":active": "scale(0.94)" },
	},
	body: { flexGrow: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", paddingInline: space.xl },
})

export const NewAgentPageNoDeps = Html.component({
	name: "NewAgentPage",
	model: Schema.Struct({ outcome: Schema.NullOr(Outcome) }),
	message: NewAgentPageMessage,
	restore: () => ({ outcome: null }),
}).make({
	init: () => ({ outcome: null }),
	update: {
		SubmittedAgentCreate: ($, agent) => $.evolve({ outcome: pending("create") }).run(CreateAgent.make({
			name: agent.name, persona: agent.persona, ...(agent.job === undefined ? {} : { job: agent.job }),
		})),
		SucceededCreateAgent: ($, { agent }) => $.evolve({ outcome: null }).run(Router.push(BotConsoleRoute, BotConsoleRoute.Agent({ params: { agent } })).pipe(Command.asNoop)),
		FailedCreateAgent: ($, { reason }) => $.evolve({ outcome: refused("create", reason) }),
	},
	view: (h, model) =>
		h.section.attrs({ "aria-labelledby": "new-agent-title", ...sx(styles.root) }).children(
			h.header.attrs(sx(styles.head)).children(
				h.a.attrs({ href: homeHref, "aria-label": "All agents", ...sx(styles.back) }).children(TemplateIcon(h, "back", 18)),
				h.h1.attrs({ id: "new-agent-title", ...sx(styles.title) }).children("New agent"),
			),
			h.div.attrs(sx(styles.body)).children(AgentCreate(h, {
				props: { suggestions: suggestions.map((s) => ({ ...s, persona: { ...s.persona } })), outcome: model.outcome, agentId: "bot-console-new-agent" },
				onEmit: {
					Submitted: ({ name, persona, job }) => NewAgentPageMessage.SubmittedAgentCreate({ name, persona, ...(job === undefined ? {} : { job }) }),
				},
			})),
		),
})

export const NewAgentPage = NewAgentPageNoDeps.pipe(Component.provide(CreateAgent.layer.pipe(Layer.provide(AgentsLive))))
