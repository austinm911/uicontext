import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { ConversationList } from "../../../../src/chat/ConversationList.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { chatNow } from "../_shared/ai-chat.ts"

export const example = {
	title: "Before the first chat",
	description: "A new account has nothing to list yet, and the list says where chats will appear.",
	order: 2,
}

const styles = stylex.create({ frame: { display: "flex", flexDirection: "column", inlineSize: "min(100%, 17rem)", blockSize: "12rem", padding: space.md } })

export const EmptyChatList = Html.component({ name: "EmptyChatList", model: Schema.Struct({}), message: Schema.Never }).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) =>
		h.div.attrs(sx(styles.frame)).children(
			ConversationList(h, {
				props: { conversations: [], now: chatNow, href: "#:id" },
				onEmit: { RequestedRename: () => undefined, RequestedPin: () => undefined, RequestedMove: () => undefined, RequestedShare: () => undefined, RequestedDelete: () => undefined },
			}),
		),
})
