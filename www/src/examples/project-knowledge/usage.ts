import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ProjectKnowledge } from "../../../../src/chat/ProjectKnowledge.ts"
import type { KnowledgeFile } from "../../../../src/domain/Chat.ts"

const Message = UiSchema.TaggedEnum({
	AddedKnowledge: { files: Schema.Array(Schema.instanceOf(File)) },
	RemovedKnowledge: { id: Schema.String },
	SavedInstructions: { instructions: Schema.String },
})

// the project owns its files and instructions: upload what's added, store what's saved
export const Knowledge = (h: Html.H<typeof Message.Type>, files: ReadonlyArray<KnowledgeFile>, instructions: string, now: string) =>
	ProjectKnowledge(h, {
		props: { files, instructions, now },
		onEmit: {
			RequestedAdd: ({ files: added }) => Message.AddedKnowledge({ files: added }),
			RequestedRemove: ({ id }) => Message.RemovedKnowledge({ id }),
			RequestedInstructions: ({ instructions: text }) => Message.SavedInstructions({ instructions: text }),
		},
	})
