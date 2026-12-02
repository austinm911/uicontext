import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ConversationList } from "../../../../src/chat/ConversationList.ts"
import type { ChatProject, ConversationSummary } from "../../../../src/domain/Chat.ts"

const Message = UiSchema.TaggedEnum({
	RenamedChat: { id: Schema.String, title: Schema.String },
	PinnedChat: { id: Schema.String, pinned: Schema.Boolean },
	MovedChat: { id: Schema.String, project: Schema.NullOr(Schema.String) },
	SharedChat: { id: Schema.String },
	DeletedChat: { id: Schema.String },
})

// apply each change to your list at once, and offer Undo for a delete
export const Chats = (h: Html.H<typeof Message.Type>, chats: ReadonlyArray<ConversationSummary>, projects: ReadonlyArray<ChatProject>, now: string, current?: string) =>
	ConversationList(h, {
		props: { conversations: chats, projects, now, href: "/c/:id", ...(current === undefined ? {} : { current }) },
		onEmit: {
			RequestedRename: ({ id, title }) => Message.RenamedChat({ id, title }),
			RequestedPin: ({ id, pinned }) => Message.PinnedChat({ id, pinned }),
			RequestedMove: ({ id, project }) => Message.MovedChat({ id, project }),
			RequestedShare: ({ id }) => Message.SharedChat({ id }),
			RequestedDelete: ({ id }) => Message.DeletedChat({ id }),
		},
	})
