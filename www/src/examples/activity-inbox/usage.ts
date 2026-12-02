import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ActivityFilter, ActivityInbox, type ActivityItem } from "../../../../src/kit/ActivityInbox.ts"

const Message = UiSchema.TaggedEnum({
	ChoseFilter: { filter: ActivityFilter },
	ReadItems: { ids: Schema.Array(Schema.String) },
})

export const Inbox = (h: Html.H<typeof Message.Type>, items: ReadonlyArray<ActivityItem>, filter: ActivityFilter, now: string) =>
	ActivityInbox(h, {
		props: { items, filter, now },
		onEmit: {
			RequestedFilter: ({ filter }) => Message.ChoseFilter({ filter }),
			RequestedMarkRead: ({ id }) => Message.ReadItems({ ids: [id] }),
			RequestedMarkAllRead: ({ ids }) => Message.ReadItems({ ids }),
		},
	})
