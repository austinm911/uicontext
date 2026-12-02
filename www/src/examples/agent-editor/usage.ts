import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { AgentEditor } from "../../../../src/kit/AgentEditor.ts"

const Message = UiSchema.TaggedEnum({
	SavedAgent: { name: Schema.optional(Schema.String), instructions: Schema.optional(Schema.String) },
	ChoseAgentModel: { model: Schema.String },
})

// your app owns the agent's settings; the editor asks for each change
export const SupportBotSettings = (h: Html.H<typeof Message.Type>, agent: { readonly instructions: string; readonly model: string }) =>
	AgentEditor(h, {
		props: {
			id: "support-bot",
			name: "Support bot",
			instructions: { value: agent.instructions },
			model: {
				value: agent.model,
				options: [
					{ value: "fast", label: "Fast" },
					{ value: "balanced", label: "Balanced" },
				],
			},
			can: ["edit"],
		},
		onEmit: {
			RequestedSave: ({ name, instructions }) => Message.SavedAgent({ name, instructions }),
			RequestedModel: ({ model }) => Message.ChoseAgentModel({ model }),
			RequestedTool: () => undefined,
			RequestedChoice: () => undefined,
			RequestedAddKnowledge: () => undefined,
			RequestedRemoveKnowledge: () => undefined,
			RequestedPublish: () => undefined,
			RequestedEdit: () => undefined,
			RequestedDelete: () => undefined,
		},
	})
