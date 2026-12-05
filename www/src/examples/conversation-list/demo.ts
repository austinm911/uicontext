import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { ConversationList } from "../../../../src/chat/ConversationList.ts"
import { ConversationSummary } from "../../../../src/domain/Chat.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { chatList, chatNow, chatProjects } from "../_shared/ai-chat.ts"
import { only } from "../../../../src/Emit.ts"

export const example = {
	title: "A chat app's sidebar",
	description: "Search, then open ⋯ on any chat to rename it in place, pin it, file it under a project or delete it.",
	order: 1,
}

const Message = UiSchema.TaggedEnum({
	RenamedChat: { id: Schema.String, title: Schema.String },
	PinnedChat: { id: Schema.String, pinned: Schema.Boolean },
	MovedChat: { id: Schema.String, project: Schema.NullOr(Schema.String) },
	DeletedChat: { id: Schema.String },
})

const styles = stylex.create({
	frame: { display: "flex", flexDirection: "column", inlineSize: "min(100%, 17rem)", blockSize: "34rem", padding: space.md, borderRadius: corner.card, backgroundColor: color.raised, boxShadow: `inset 0 0 0 1px ${color.line}` },
})

export const ChatSidebarDemo = Html.component({
	name: "ChatSidebarDemo",
	model: Schema.Struct({ chats: Schema.Array(ConversationSummary) }),
	message: Message,
}).make({
	init: () => ({ chats: chatList }),
	update: {
		RenamedChat: ($, { id, title }) => $.evolve({ chats: (all) => all.map((c) => (c.id === id ? { ...c, title } : c)) }),
		PinnedChat: ($, { id, pinned }) => $.evolve({ chats: (all) => all.map((c) => (c.id === id ? { ...c, pinned } : c)) }),
		MovedChat: ($, { id, project }) => $.evolve({ chats: (all) => all.map((c) => (c.id === id ? { ...c, project } : c)) }),
		DeletedChat: ($, { id }) => $.evolve({ chats: (all) => all.filter((c) => c.id !== id) }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			ConversationList(h, {
				props: { conversations: model.chats, projects: chatProjects, now: chatNow, current: "webhooks", href: "#:id", timeZone: "UTC" },
				onEmit: only({
					RequestedRename: ({ id, title }) => Message.RenamedChat({ id, title }),
					RequestedPin: ({ id, pinned }) => Message.PinnedChat({ id, pinned }),
					RequestedMove: ({ id, project }) => Message.MovedChat({ id, project }),
					RequestedDelete: ({ id }) => Message.DeletedChat({ id }),
				}),
			}),
		),
})
