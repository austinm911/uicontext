import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Approval, ApprovalState } from "../../../../src/kit/Approval.ts"
import { Channel, ChannelMessage } from "../../../../src/kit/Channel.ts"
import { Composer } from "../../../../src/kit/Composer.ts"
import { toggleReaction } from "../../../../src/kit/Reactions.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, radius } from "../../../../src/tokens.stylex.ts"
import { ada, ben, channel, members, moveApproval, now, scout } from "../_shared/team.ts"

const styles = stylex.create({
	frame: {
		display: "grid",
		gridTemplateRows: "minmax(0, 1fr) auto",
		blockSize: 560,
		inlineSize: "min(100%, 44rem)",
		overflow: "hidden",
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: radius.lg,
		backgroundColor: color.panel,
	},
	composer: { padding: 12 },
})

const Message = UiSchema.TaggedEnum({
	ReactedChannel: { message: Schema.String, emoji: Schema.String, on: Schema.Boolean },
	DismissedChannelMessage: { message: Schema.String },
	EditedChannelMessage: { message: Schema.String, body: Schema.String },
	ChoseMove: { choice: Schema.String },
	SentMessage: { text: Schema.String },
})

export const TeamChannel = Html.component({
	name: "TeamChannel",
	model: Schema.Struct({ messages: Schema.Array(ChannelMessage), move: ApprovalState, sent: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ messages: channel, move: { _tag: "Pending" }, sent: 0 }),
	update: {
		// show each change at once; a real app also sends it to the server
		ReactedChannel: ($, { message, emoji, on }) => $.evolve({
			messages: (all) => all.map((m) => m.id === message ? { ...m, reactions: toggleReaction(m.reactions ?? [], emoji, on, ada.name) } : m),
		}),
		DismissedChannelMessage: ($, { message }) => $.evolve({ messages: (all) => all.filter((m) => m.id !== message) }),
		EditedChannelMessage: ($, { message, body }) => $.evolve({
			messages: (all) => all.map((m) => m.id === message ? { ...m, body, edited: true } : m),
		}),
		ChoseMove: ($, { choice }) => $.evolve({ move: { _tag: "Answered", choice, actor: ada, at: "2026-12-01T09:48:00Z" } }),
		// ids come from a counter, never from the list's length, which shrinks when a message goes
		SentMessage: ($, { text }) => $.evolve({
			sent: (n) => n + 1,
			messages: (all) => [...all, { id: `ada-${$.model.sent + 1}`, actor: ada, at: "2026-12-01T09:50:00Z", body: text }],
		}),
	},
	view: (h, { messages, move }) =>
		h.div.attrs(sx(styles.frame)).children(
			Channel(h, {
				key: "triage",
				// Ada last read Scout's question: what came after it is marked New
				props: { label: "#triage", messages, me: ada.id, lastRead: "c4", now, timeZone: "UTC", typing: [ben], can: ["react", "reply", "edit"] },
				onEmit: {
					RequestedReaction: ({ message, emoji, on }) => Message.ReactedChannel({ message, emoji, on }),
					RequestedDismiss: ({ message }) => Message.DismissedChannelMessage({ message }),
					RequestedEdit: ({ message, body }) => Message.EditedChannelMessage({ message, body }),
					RequestedOpenThread: () => undefined,
					RequestedAction: () => undefined,
					RequestedSave: () => undefined,
					RequestedDelete: () => undefined,
					RequestedRetry: () => undefined,
					RequestedMarkUnread: () => undefined,
				},
				// Scout's empty message is its approval card, inline in the channel
				renderBody: (message) => message.id !== "c4" ? undefined : Approval(h, {
					key: "move",
					props: { ...moveApproval, actor: scout, can: ["answer"], state: move, timeZone: "UTC", expires: "Expires in 30 min" },
					onEmit: { Chose: ({ choice }) => Message.ChoseMove({ choice }) },
				}),
			}),
			h.div.attrs(sx(styles.composer)).children(Composer(h, {
				props: { label: "Message #triage", placeholder: "Message #triage… @ to mention", mentionables: members },
				onEmit: { Sent: ({ text }) => Message.SentMessage({ text }), Attached: () => undefined, RequestedStop: () => undefined, RequestedEditLast: () => undefined, Drafted: () => undefined },
			})),
		),
})

export const example = { title: "Team channel" }
