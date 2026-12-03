import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { ProjectKnowledge } from "../../../../src/chat/ProjectKnowledge.ts"
import { KnowledgeFile } from "../../../../src/domain/Chat.ts"
import { sx } from "../../../../src/Sx.ts"

export const example = {
	title: "Files and instructions for a project",
	description: "Add files with the button or drop them on the card. Set instructions once, and every chat in the project follows them.",
	order: 1,
}

const now = "2026-12-01T10:00:00Z"
const Message = UiSchema.TaggedEnum({
	AddedFiles: { files: Schema.Array(Schema.Struct({ name: Schema.String, size: Schema.Number, type: Schema.String })) },
	RemovedFile: { id: Schema.String },
	SavedInstructions: { instructions: Schema.String },
})

const styles = stylex.create({ frame: { width: "min(100%, 22rem)" } })

export const ProjectKnowledgeDemo = Html.component({
	name: "ProjectKnowledgeDemo",
	model: Schema.Struct({ files: Schema.Array(KnowledgeFile), instructions: Schema.String, added: Schema.Number }),
	message: Message,
}).make({
	init: () => ({
		files: [
			{ id: "a", name: "Customer feedback transcript.pdf", size: 412_000, type: "application/pdf", addedAt: "2026-12-01T09:59:30Z" },
			{ id: "b", name: "Survey results.docx", size: 88_000, addedAt: "2026-11-30T16:00:00Z" },
		],
		instructions: "",
		added: 0,
	}),
	update: {
		AddedFiles: ($, { files }) => $.evolve({
			added: (n) => n + files.length,
			files: (all) => [...files.map((f, i) => ({ id: `new-${$.model.added + i}`, name: f.name, size: f.size, type: f.type, addedAt: now })), ...all],
		}),
		RemovedFile: ($, { id }) => $.evolve({ files: (all) => all.filter((f) => f.id !== id) }),
		SavedInstructions: ($, { instructions }) => $.evolve({ instructions }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			ProjectKnowledge(h, {
				props: { files: model.files, instructions: model.instructions, now },
				onEmit: {
					RequestedAdd: ({ files }) => Message.AddedFiles({ files: files.map((f) => ({ name: f.name, size: f.size, type: f.type })) }),
					RequestedRemove: ({ id }) => Message.RemovedFile({ id }),
					RequestedInstructions: ({ instructions }) => Message.SavedInstructions({ instructions }),
				},
			}),
		),
})
