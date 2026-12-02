import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { AgentEditor } from "../../../../src/kit/AgentEditor.ts"

export const example = {
	title: "A team's support bot",
	description:
		"Instructions with fields to insert, a model with its cost, tools an admin has turned off, and a change waiting to publish. Save keeps a draft; Publish ships it.",
	order: 1,
}

const Message = UiSchema.TaggedEnum({
	Saved: { name: Schema.optional(Schema.String), description: Schema.optional(Schema.String), instructions: Schema.optional(Schema.String) },
	ChoseModel: { model: Schema.String },
	ToggledTool: { tool: Schema.String, on: Schema.Boolean },
	Published: {},
})

const Model = Schema.Struct({
	name: Schema.String,
	description: Schema.String,
	instructions: Schema.String,
	model: Schema.String,
	tools: Schema.Array(Schema.String),
	version: Schema.Number,
	changed: Schema.Boolean,
})

export const SupportBot = Html.component({ name: "SupportBot", model: Model, message: Message }).make({
	init: () => ({
		name: "Support bot",
		description: "Answers billing questions in #help and hands off to a person when unsure",
		instructions:
			"Answer billing questions for {Customer} using the help center. Quote the article you used.\nIf a refund is over $200, hand off to the on-call person in #billing; don't promise anything.",
		model: "balanced",
		tools: ["search", "lookup"],
		version: 6,
		changed: false,
	}),
	update: {
		Saved: ($, s) =>
			$.evolve({
				name: s.name ?? $.model.name,
				description: s.description ?? $.model.description,
				instructions: s.instructions ?? $.model.instructions,
				changed: true,
			}),
		ChoseModel: ($, { model }) => $.evolve({ model, changed: true }),
		ToggledTool: ($, { tool, on }) => $.evolve({ tools: (t) => (on ? [...t, tool] : t.filter((x) => x !== tool)), changed: true }),
		Published: ($) => $.evolve({ changed: false, version: (v) => v + 1 }),
	},
	view: (h, model) =>
		AgentEditor(h, {
			props: {
				id: "support-bot",
				agentId: "agent-editor-support-bot",
				name: model.name,
				description: model.description,
				picture: { emoji: "🛟" },
				instructions: {
					value: model.instructions,
					hint: "Say what it should do in plain words. Insert a field to use the customer's data.",
					maxLength: 4000,
					tokens: [
						{ insert: "{Customer}", label: "Customer" },
						{ insert: "{Plan}", label: "Plan" },
						{ insert: "{Last invoice}", label: "Last invoice" },
					],
				},
				model: {
					value: model.model,
					hint: "Smarter models answer harder questions and cost more per reply.",
					options: [
						{ value: "fast", label: "Fast", note: "1x", description: "Short, factual answers." },
						{ value: "balanced", label: "Balanced", note: "3x", description: "Reads several articles before it answers." },
						{ value: "deep", label: "Deep reasoning", note: "8x", disabled: "Your plan doesn't include it" },
					],
				},
				tools: {
					hint: "What it may do while it answers.",
					items: [
						{ id: "search", label: "Search the help center", on: model.tools.includes("search") },
						{ id: "lookup", label: "Look up a customer's invoices", description: "Read-only.", on: model.tools.includes("lookup") },
						{ id: "refund", label: "Issue refunds", on: false, disabled: "Your admin keeps refunds with people." },
					],
				},
				version: model.changed
					? { state: "changed", label: `v${model.version}`, note: "Replies in progress keep the version they started with." }
					: { state: "published", label: `v${model.version}` },
				can: ["edit", "publish"],
			},
			onEmit: {
				RequestedSave: (s) => Message.Saved(s),
				RequestedModel: ({ model }) => Message.ChoseModel({ model }),
				RequestedTool: ({ tool, on }) => Message.ToggledTool({ tool, on }),
				RequestedChoice: () => undefined,
				RequestedAddKnowledge: () => undefined,
				RequestedRemoveKnowledge: () => undefined,
				RequestedPublish: () => Message.Published(),
				RequestedEdit: () => undefined,
				RequestedDelete: () => undefined,
			},
		}),
})
