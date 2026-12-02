import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Block } from "../../../../src/kit/Blocks.ts"
import { Editor } from "../../../../src/kit/Editor.ts"

const Message = UiSchema.TaggedEnum({ EditedBody: { blocks: Schema.Array(Block) } })

// the app holds the blocks; every edit comes back as the whole next document
export const PageBody = (h: Html.H<typeof Message.Type>, blocks: ReadonlyArray<Block>) =>
	Editor(h, {
		props: { id: "page-body", label: "Page content", blocks, placeholder: "Type / for blocks" },
		onEmit: {
			Changed: ({ blocks }) => Message.EditedBody({ blocks }),
			ChoseCommand: () => undefined,
			QueriedMention: () => undefined,
			RequestedAction: () => undefined,
			OpenedLink: () => undefined,
			OpenedMention: () => undefined,
			OpenedComment: () => undefined,
			Blurred: () => undefined,
			RequestedUpload: () => undefined,
		},
	})
