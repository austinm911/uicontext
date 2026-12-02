import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Inbox, type InboxItem } from "../../../../src/kit/Inbox.ts"

const Message = UiSchema.TaggedEnum({
	OpenedInboxRow: { item: Schema.String },
	DoneInboxRow: { item: Schema.String },
	ReadInboxRows: { items: Schema.Array(Schema.String), read: Schema.Boolean },
	AnsweredInboxRow: { item: Schema.String, action: Schema.String },
})

// your app owns the rows: mark them read or done on its server, then pass the new list back
export const MyInbox = (h: Html.H<typeof Message.Type>, items: ReadonlyArray<InboxItem>) =>
	Inbox(h, {
		props: { label: "Inbox", items },
		onEmit: {
			RequestedOpen: ({ item }) => Message.OpenedInboxRow({ item }),
			RequestedDone: ({ item }) => Message.DoneInboxRow({ item }),
			RequestedRead: (e) => Message.ReadInboxRows(e),
			RequestedSnooze: () => undefined,
			RequestedAction: (e) => Message.AnsweredInboxRow(e),
			RequestedUndo: () => undefined,
		},
	})
