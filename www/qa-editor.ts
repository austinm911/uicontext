import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Block, makeBlock, Range } from "../src/kit/Blocks.ts"
import { Editor, EditorComment } from "../src/kit/Editor.ts"

const Message = UiSchema.TaggedEnum({
	Edited: { blocks: Schema.Array(Block) },
	Commented: { range: Range },
	Event: { name: Schema.String },
})

export const QaEditor = Html.component({
	name: "QaEditor",
	model: Schema.Struct({ blocks: Schema.Array(Block), comments: Schema.Array(EditorComment), events: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({
		blocks: [makeBlock("b1", "paragraph", [{ text: "Hello" }])],
		comments: [],
		events: [],
	}),
	update: {
		Edited: ($, { blocks }) => $.evolve({ blocks }),
		Commented: ($, { range }) => $.evolve({ comments: (c) => [...c, { id: `c${c.length + 1}`, range, count: 1 }] }),
		Event: ($, { name }) => $.evolve({ events: (e) => [...e, name] }),
	},
	view: (h, model) =>
		h.div.children(
			Editor(h, {
				props: {
					id: "qa",
					label: "Page",
					blocks: model.blocks,
					mentions: true,
					mentionOptions: [
						{ kind: "person", id: "ana", label: "Ana Ruiz", detail: "ana@example.com" },
						{ kind: "page", id: "roadmap", label: "Roadmap 2027", icon: "🧭" },
					],
					actions: [{ id: "comment", label: "Comment" }],
					comments: model.comments,
					placeholder: "Type / for blocks",
				},
				onEmit: {
					Changed: ({ blocks }) => Message.Edited({ blocks }),
					ChoseCommand: ({ command }) => Message.Event({ name: `command:${command}` }),
					QueriedMention: ({ query }) => Message.Event({ name: `mention:${query}` }),
					RequestedAction: ({ action, range }) => (action === "comment" ? Message.Commented({ range }) : Message.Event({ name: action })),
					OpenedLink: ({ href }) => Message.Event({ name: `link:${href}` }),
					OpenedMention: ({ mention }) => Message.Event({ name: `openmention:${mention.id}` }),
					OpenedComment: ({ comment }) => Message.Event({ name: `opencomment:${comment}` }),
					Blurred: () => undefined,
				},
			}),
			h.pre.attrs({ id: "qa-out", style: "font-size:11px;white-space:pre-wrap;margin-top:40px" }).children(JSON.stringify(model.blocks)),
			h.pre.attrs({ id: "qa-events", style: "font-size:11px" }).children(model.events.join("\n")),
		),
})
