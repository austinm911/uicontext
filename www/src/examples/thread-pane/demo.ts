import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Channel, ChannelMessage } from "../../../../src/kit/Channel.ts"
import { Composer } from "../../../../src/kit/Composer.ts"
import { ThreadPane } from "../../../../src/kit/ThreadPane.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, radius } from "../../../../src/tokens.stylex.ts"
import { ada, channel, members, now, thread } from "../_shared/team.ts"

const styles = stylex.create({
	// the channel and the pane share one row; the pane measures it to choose a side panel or a sheet
	frame: {
		display: "flex",
		blockSize: 560,
		inlineSize: "100%",
		overflow: "hidden",
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: radius.lg,
		backgroundColor: color.panel,
	},
	channel: { display: "grid", flexGrow: 1, minInlineSize: 0 },
})

const Message = UiSchema.TaggedEnum({
	OpenedThread: { message: Schema.String },
	ClosedThread: {},
	SentReply: { text: Schema.String },
})

export const TriageThread = Html.component({
	name: "TriageThread",
	model: Schema.Struct({ open: Schema.NullOr(Schema.String), replies: Schema.Array(ChannelMessage) }),
	message: Message,
}).make({
	init: () => ({ open: "c2", replies: thread }),
	update: {
		OpenedThread: ($, { message }) => $.evolve({ open: message }),
		ClosedThread: ($) => $.evolve({ open: null }),
		SentReply: ($, { text }) => $.evolve({
			replies: (all) => [...all, { id: `t${all.length}`, actor: ada, at: "2026-12-01T10:02:00Z", body: text }],
		}),
	},
	view: (h, { open, replies }) =>
		h.div.attrs(sx(styles.frame)).children(
			h.div.attrs(sx(styles.channel)).children(Channel(h, {
				key: "triage",
				props: { label: "#triage", agentId: "thread-pane-demo:channel", messages: channel.slice(0, 3), me: ada.id, now, timeZone: "UTC" },
				onEmit: {
					RequestedOpenThread: ({ message }) => Message.OpenedThread({ message }),
					RequestedReaction: () => undefined,
					RequestedDismiss: () => undefined,
					RequestedEdit: () => undefined, RequestedSave: () => undefined, RequestedDelete: () => undefined, RequestedRetry: () => undefined, RequestedMarkUnread: () => undefined,
					RequestedAction: () => undefined,
				},
			})),
			ThreadPane(h, {
				props: { open: open !== null, title: "Thread", subtitle: "#triage" },
				onEmit: { RequestedClose: () => Message.ClosedThread() },
				slots: {
					content: Channel(h, {
						key: "thread",
						props: { label: "Thread replies", agentId: "thread-pane-demo:thread", messages: replies, me: ada.id, now, timeZone: "UTC", thread: true },
						onEmit: { RequestedOpenThread: () => undefined, RequestedReaction: () => undefined, RequestedDismiss: () => undefined, RequestedAction: () => undefined, RequestedEdit: () => undefined, RequestedSave: () => undefined, RequestedDelete: () => undefined, RequestedRetry: () => undefined, RequestedMarkUnread: () => undefined },
					}),
					composer: Composer(h, {
						key: "reply",
						props: { label: "Reply in thread", agentId: "thread-pane-demo:reply", placeholder: "Reply…", mentionables: members, hints: false },
						onEmit: { Sent: ({ text }) => Message.SentReply({ text }), Attached: () => undefined, RequestedStop: () => undefined, RequestedEditLast: () => undefined, Drafted: () => undefined },
					}),
				},
			}),
		),
})

export const example = { title: "Beside a channel" }
