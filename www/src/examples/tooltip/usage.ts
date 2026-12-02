import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Tip } from "../../../../src/Tip.ts"

const Message = UiSchema.TaggedEnum({ RequestedOpenTip: {}, RequestedCloseTip: {} })

export const ArchiveTip = (h: Html.H<typeof Message.Type>, open: boolean) =>
	Tip(h, {
		open,
		text: "Archive  E",
		onRequestedOpen: Message.RequestedOpenTip(),
		onRequestedClose: Message.RequestedCloseTip(),
		trigger: (tooltip) => tooltip.trigger(h.button).attrs({ type: "button" }).children("Archive"),
	})
