import { Query } from "@effect/ui"
import { Schema } from "effect"

// What lands in a person's Inbox: something happened on an issue they're part of. Each notification
// names the issue, who did what, and whether it's read, snoozed or cleared.

export const NotificationKind = Schema.Literals(["assigned", "mentioned", "commented", "status", "due", "triage"])
export type NotificationKind = typeof NotificationKind.Type

export const Notification = Schema.Struct({
	id: Schema.String,
	/** the issue's key */
	issue: Schema.String,
	kind: NotificationKind,
	/** who did it: a person's id */
	actor: Schema.String,
	/** what happened, as a sentence: "Noor mentioned you in a comment" */
	text: Schema.String,
	at: Schema.String,
	read: Schema.Boolean,
	snoozedUntil: Schema.optional(Schema.String),
})
export type Notification = typeof Notification.Type

export const InboxTag = Query.Tag("issue-tracker/inbox")
