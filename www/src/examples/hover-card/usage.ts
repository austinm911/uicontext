import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { HoverCard, HoverCardState } from "../../../../src/HoverCard.ts"

const Message = UiSchema.TaggedEnum({ ChangedPreview: { preview: HoverCardState } })

export const Mention = (h: Html.H<typeof Message.Type>, preview: HoverCardState) =>
	HoverCard(h, {
		state: preview,
		onStateChange: (next) => Message.ChangedPreview({ preview: next }),
		card: () => h.div.children("Ada Lovelace · Staff engineer"),
		view: (link) => h.p.children("Thanks ", link(h.a.attr("href", "/people/ada"), "ada").children("@Ada"), "!"),
	})
