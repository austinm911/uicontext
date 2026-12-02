import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Activity, type ActivityEntry } from "../../../../src/kit/Activity.ts"

const Message = UiSchema.TaggedEnum({ RequestedRestore: { entry: Schema.String } })

// the app keeps the entries; `now` makes times read "2 hours ago" and days "Today"
export const IssueActivity = (h: Html.H<typeof Message.Type>, entries: ReadonlyArray<ActivityEntry>, now: string) =>
	Activity(h, {
		props: { label: "Activity", entries, now },
		onEmit: { RequestedRestore: ({ entry }) => Message.RequestedRestore({ entry }) },
	})
