import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Block, makeBlock } from "../../../../src/kit/Blocks.ts"
import { Editor } from "../../../../src/kit/Editor.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

// An issue's description: smaller type, no block handles, and only the blocks a description needs.

const styles = stylex.create({
	field: { display: "grid", gap: space.xs, inlineSize: "min(560px, 100%)" },
	label: { color: color.muted, fontSize: font.sm, fontWeight: 500 },
})

const Message = UiSchema.TaggedEnum({ EditedDescription: { blocks: Schema.Array(Block) } })

export const IssueDescription = Html.component({
	name: "IssueDescription",
	model: Schema.Struct({ blocks: Schema.Array(Block) }),
	message: Message,
}).make({
	init: () => ({
		blocks: [
			makeBlock("d1", "paragraph", [{ text: "Exports over 10,000 rows time out after 30 seconds." }]),
			makeBlock("d2", "todo", [{ text: "Stream the file instead of building it in memory" }], { checked: false }),
			makeBlock("d3", "todo", [{ text: "Email a link when the export is ready" }], { checked: false }),
		],
	}),
	update: { EditedDescription: ($, { blocks }) => $.evolve({ blocks }) },
	view: (h, { blocks }) =>
		h.div.attrs(sx(styles.field)).children(
			h.span.attrs(sx(styles.label)).children("Description"),
			Editor(h, {
				props: {
					id: "issue-description",
					label: "Description",
					blocks,
					compact: true,
					emptyPlaceholder: "Add a description…",
					blockTypes: ["paragraph", "bulleted", "numbered", "todo", "quote", "code"],
				},
				onEmit: {
					RequestedChange: ({ blocks }) => Message.EditedDescription({ blocks }),
					RequestedChooseCommand: () => undefined,
					RequestedQueryMention: () => undefined,
					RequestedAction: () => undefined,
					RequestedOpenLink: () => undefined,
					RequestedOpenMention: () => undefined,
					RequestedOpenComment: () => undefined,
					Blurred: () => undefined,
					RequestedUpload: () => undefined,
				},
			}),
		),
})

export const example = {
	title: "Compact",
	description: "A description field inside a record: smaller type, no handles, and a short list of block types.",
	order: 1,
}
