import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { Channel } from "../../../../src/Channel.ts"
import { Composer } from "../../../../src/Composer.ts"
import { ThreadPane } from "../../../../src/ThreadPane.ts"
import { sx } from "../../../../src/Sx.ts"
import { ada, members, now } from "../_shared/team.ts"
import { thread } from "../_shared/triage.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	frame: { display: "flex", alignItems: "center", gap: space.lg },
})

const Message = UiSchema.TaggedEnum({ ClickedOpen: {}, ClosedThread: {} })

export const ThreadSheet = Html.component({
	name: "ThreadSheet",
	model: Schema.Struct({ open: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ open: false }),
	update: {
		ClickedOpen: ($) => $.evolve({ open: true }),
		ClosedThread: ($) => $.evolve({ open: false }),
	},
	view: (h, { open }) =>
		h.div.attrs(sx(styles.frame)).children(
			Button(h, { emphasis: "outline" }).on("click", Message.ClickedOpen()).children("Open thread (3 replies)"),
			ThreadPane(h, {
				// a breakpoint wider than the space it has: here it always opens as a bottom sheet, as on a phone
				props: { open, title: "Thread", subtitle: "#triage", breakpoint: 4000 },
				onEmit: { RequestedClose: () => Message.ClosedThread() },
				slots: {
					content: Channel(h, {
						key: "thread",
						props: { label: "Thread replies", agentId: "thread-pane-sheet:thread", messages: thread, me: ada.id, now, timeZone: "UTC", thread: true },
						onEmit: { RequestedOpenThread: () => undefined, RequestedReaction: () => undefined, RequestedDismiss: () => undefined, RequestedAction: () => undefined, RequestedEdit: () => undefined, RequestedSave: () => undefined, RequestedDelete: () => undefined, RequestedRetry: () => undefined, RequestedMarkUnread: () => undefined },
					}),
					composer: Composer(h, {
						key: "reply",
						props: { label: "Reply in thread", agentId: "thread-pane-sheet:reply", placeholder: "Reply…", mentionables: members, hints: false },
						onEmit: { RequestedSend: () => undefined, RequestedAttach: () => undefined, RequestedStop: () => undefined, RequestedSchedule: () => undefined, RequestedPickShortcut: () => undefined, RequestedEditLast: () => undefined, RequestedDraft: () => undefined },
					}),
				},
			}),
		),
})

export const example = {
	title: "As a sheet",
	description: "When the space it sits in is narrower than `breakpoint`, the thread opens as a bottom sheet instead of a side panel.",
	order: 1,
	uses: "channel composer domain",
}
