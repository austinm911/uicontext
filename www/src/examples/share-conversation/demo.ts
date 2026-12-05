import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { ShareConversation, SharedLink } from "../../../../src/chat/ShareConversation.ts"
import { chatNow } from "../_shared/ai-chat.ts"

export const example = {
	title: "Share a chat",
	description: "Create a link, send two more messages, and the dialog says they aren't in it until you update it.",
	order: 1,
	uses: "domain",
}

const Message = UiSchema.TaggedEnum({
	ClickedShare: {},
	ClickedAddMessages: {},
	ClosedShare: {},
	CreatedLink: { showName: Schema.Boolean },
	DeletedLink: {},
})

export const ShareDemo = Html.component({
	name: "ShareDemo",
	model: Schema.Struct({ open: Schema.Boolean, messages: Schema.Number, link: Schema.NullOr(SharedLink) }),
	message: Message,
}).make({
	init: () => ({ open: false, messages: 6, link: null }),
	update: {
		ClickedShare: ($) => $.evolve({ open: true }),
		ClickedAddMessages: ($) => $.evolve({ messages: (n) => n + 2 }),
		ClosedShare: ($) => $.evolve({ open: false }),
		CreatedLink: ($, { showName }) => $.evolve({ link: { url: `https://chat.example.com/share/launch-plan-${$.model.messages}`, createdAt: chatNow, messages: $.model.messages, showName } }),
		DeletedLink: ($) => $.evolve({ link: null, open: false }),
	},
	view: (h, model) =>
		h.div.children(
			Button(h, {}).on("click", Message.ClickedShare()).children("Share chat"),
			" ",
			Button(h, { emphasis: "ghost" }).on("click", Message.ClickedAddMessages()).children("Send two more messages"),
			ShareConversation(h, {
				props: { open: model.open, title: "Six-week launch plan", messages: model.messages, link: model.link, now: chatNow },
				onEmit: {
					RequestedClose: () => Message.ClosedShare(),
					RequestedLink: ({ showName }) => Message.CreatedLink({ showName }),
					RequestedUpdate: ({ showName }) => Message.CreatedLink({ showName }),
					RequestedDelete: () => Message.DeletedLink(),
				},
			}),
		),
})
