import { UiSchema } from "@effect/ui"
import { BrowserHost, Html } from "@effect/ui/html"
import { Effect, Layer, Schema } from "effect"
import { Block, paragraph, plainText } from "./ui/uicontext/components/kit/Blocks.ts"
import { Editor } from "./ui/uicontext/components/kit/Editor.ts"
import "./base.css"

const Message = UiSchema.TaggedEnum({ Edited: { blocks: Schema.Array(Block) } })
const App = Html.component({
	name: "RegistryEditor",
	model: Schema.Struct({ blocks: Schema.Array(Block) }),
	message: Message,
}).make({
	init: () => ({ blocks: [paragraph("p1", "Start")] }),
	update: { Edited: ($, { blocks }) => $.evolve({ blocks }) },
	view: (h, model) => h.div.children(
		Editor(h, {
			key: "editor",
			props: { id: "notes", label: "Notes", blocks: model.blocks },
			onEmit: {
				Changed: ({ blocks }) => Message.Edited({ blocks }),
				ChoseCommand: () => undefined,
				QueriedMention: () => undefined,
				RequestedAction: () => undefined,
				OpenedLink: () => undefined,
				OpenedMention: () => undefined,
				OpenedComment: () => undefined,
				RequestedUpload: () => undefined,
				Blurred: () => undefined,
			},
		}),
		h.output.children(model.blocks.map((block) => plainText(block.content)).join("\n")),
	),
})

Effect.runFork(Layer.launch(BrowserHost.mount(App, {}, document.querySelector("main")!)))
