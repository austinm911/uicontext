import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { DeliverableCard, type DeliverableContent, DeliverableViewer } from "../../../../src/Deliverable.ts"
import { only } from "../../../../src/Emit.ts"

const Message = UiSchema.TaggedEnum({ ClickedOpen: { id: Schema.String }, ClickedDownload: { id: Schema.String }, ClosedViewer: {} })

const content: DeliverableContent = { _tag: "Slides", slides: [{ cover: true, title: "Q3 review" }, { title: "Revenue", bullets: ["Up 18% on Q2"] }] }

// the card in the conversation; the viewer where the app shows it, opened on the slide the agent added
export const Deck = (h: Html.H<typeof Message.Type>, open: boolean) => [
	DeliverableCard(h, { name: "Q3-Review.pptx", content, open, onOpen: Message.ClickedOpen({ id: "q3" }), onDownload: Message.ClickedDownload({ id: "q3" }) }),
	open && DeliverableViewer(h, {
		props: { id: "q3", name: "Q3-Review.pptx", content, initialPage: 1, changed: [1] },
		onEmit: only({
			RequestedClose: () => Message.ClosedViewer(),
			RequestedDownload: ({ id }) => Message.ClickedDownload({ id }),
		}),
	}),
]
