import { Command, Component, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { accepted, Outcome, refused } from "../../../domain/Outcome.ts"
import { MemoryViewer } from "../../../kit/Memory.ts"
import { Agent, timeZone } from "../domain/Agent.ts"
import { ListMemory, MemoryTag } from "../queries/ListMemory.ts"
import { Agents, AgentsLive, type MemoryChange } from "../services/Agents.ts"

// What an agent remembers, in its side panel: correct a memory in place, forget it, approve what the
// agent proposes to remember, or start it over. Teach it new things in the conversation.

const Action = Schema.Literals(["Correct", "Forget", "Approve", "Reset"])

export const MemoryPanelMessage = UiSchema.TaggedEnum({
	RequestedMemoryChange: { action: Action, entry: Schema.optional(Schema.String), text: Schema.optional(Schema.String), request: Schema.optional(Schema.String) },
	SucceededChangeMemory: { request: Schema.optional(Schema.String) },
	FailedChangeMemory: { request: Schema.optional(Schema.String), reason: Schema.String },
})

export class ChangeMemory extends Command.Service<ChangeMemory>()("bot-console/ChangeMemory", {
	args: { agent: Schema.String, action: Action, entry: Schema.optional(Schema.String), text: Schema.optional(Schema.String), request: Schema.optional(Schema.String) },
	success: MemoryPanelMessage,
	invalidates: () => [MemoryTag],
}) {
	static readonly layer = this.toLayer(Agents.useSync((agents) => ({ agent, action, entry, text, request }) => {
		const change: MemoryChange = action === "Reset" ? { _tag: "Reset" }
			: action === "Correct" ? { _tag: "Correct", entry: entry ?? "", text: text ?? "" }
			: { _tag: action, entry: entry ?? "" }
		return agents.changeMemory(agent, change).pipe(Effect.match({
			onSuccess: () => MemoryPanelMessage.SucceededChangeMemory(request === undefined ? {} : { request }),
			onFailure: ({ reason }) => MemoryPanelMessage.FailedChangeMemory(request === undefined ? { reason } : { request, reason }),
		}))
	}))
}

const MemoryPanelModel = Schema.Struct({
	pending: Schema.NullOr(Schema.Struct({ action: Schema.String, entry: Schema.optional(Schema.String) })),
	refusal: Schema.NullOr(Schema.String),
	outcome: Schema.NullOr(Outcome),
})

export const MemoryPanelNoDeps = Html.component({
	name: "MemoryPanel",
	props: Schema.Struct({ agent: Agent }),
	model: MemoryPanelModel,
	message: MemoryPanelMessage,
	queries: { memory: { query: ListMemory, args: ({ props }) => ({ agent: props.agent.id }) } },
	restore: () => ({ pending: null, refusal: null, outcome: null }),
}).make({
	init: () => ({ pending: null, refusal: null, outcome: null }),
	update: {
		RequestedMemoryChange: ($, change) => $.evolve({
			pending: { action: change.action.toLowerCase(), ...(change.entry === undefined ? {} : { entry: change.entry }) },
			refusal: null,
		}).run(ChangeMemory.make({ agent: $.props.agent.id, ...change })),
		SucceededChangeMemory: ($, { request }) => $.evolve({ pending: null, outcome: request === undefined ? $.model.outcome : accepted(request) }),
		FailedChangeMemory: ($, { request, reason }) => $.evolve({ pending: null, refusal: reason, outcome: request === undefined ? $.model.outcome : refused(request, reason) }),
	},
	view: (h, model) => {
		const { agent } = h.props
		const result = h.queries.memory
		const ask = (action: typeof Action.Type, entry?: string, text?: string, request?: string) =>
			MemoryPanelMessage.RequestedMemoryChange({ action, ...(entry === undefined ? {} : { entry }), ...(text === undefined ? {} : { text }), ...(request === undefined ? {} : { request }) })
		return MemoryViewer(h, {
			key: agent.id,
			props: {
				id: agent.id, label: "Memory", agentId: `bot-console-memory:${agent.id}`,
				entries: AsyncResult.getOrElse(result, () => []), status: AsyncResult.isSuccess(result) ? "ready" : "loading",
				can: ["correct", "forget", "approve", "reset"], timeZone, locale: "en-US",
				empty: { title: "Nothing yet", hint: `Tell ${agent.name} something to remember, like “I only take meetings after 10.”` },
				resetText: `Everything ${agent.name} remembers. It starts from nothing in its next conversation.`,
				pending: model.pending, refusal: model.refusal, outcome: model.outcome,
			},
			onEmit: {
				RequestedCorrect: ({ entry, text, request }) => ask("Correct", entry, text, request),
				RequestedForget: ({ entry }) => ask("Forget", entry),
				RequestedApprove: ({ entry }) => ask("Approve", entry),
				RequestedReject: ({ entry }) => ask("Forget", entry),
				RequestedMemory: () => undefined,
				RequestedImport: () => undefined,
				RequestedReset: () => ask("Reset"),
			},
		})
	},
})

export const MemoryPanel = MemoryPanelNoDeps.pipe(Component.provide(Layer.mergeAll(ListMemory.layer, ChangeMemory.layer).pipe(Layer.provide(AgentsLive))))
