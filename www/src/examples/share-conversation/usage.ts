import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ShareConversation, type SharedLink } from "../../../../src/chat/ShareConversation.ts"

const Message = UiSchema.TaggedEnum({
	ClosedShare: {},
	CreatedLink: { showName: Schema.Boolean },
	DeletedLink: {},
})

// make or refresh the snapshot on your server, then pass the link back as `link`
export const ShareChat = (h: Html.H<typeof Message.Type>, chat: { readonly title: string; readonly messages: number; readonly link: SharedLink | null }, open: boolean, now: string) =>
	ShareConversation(h, {
		props: { open, title: chat.title, messages: chat.messages, link: chat.link, now },
		onEmit: {
			RequestedClose: () => Message.ClosedShare(),
			RequestedLink: ({ showName }) => Message.CreatedLink({ showName }),
			RequestedUpdate: ({ showName }) => Message.CreatedLink({ showName }),
			RequestedDelete: () => Message.DeletedLink(),
		},
	})
