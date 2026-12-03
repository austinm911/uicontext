import { Subscription, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema, Stream } from "effect"
import { closeToast, showToast, ToastProvider, ToastVariant } from "../../../Toast.ts"

// The root renders the Toaster, so it sits above the toasts' provider and can't post to it. It
// writes what to say as `notices` instead, and this child, inside the Toaster, posts each one once.
// A notice's `key` is unique; its `id` is the toast's, so a later notice with the same id replaces
// the toast, and `close` takes one away first.

export const Notice = Schema.Struct({
	key: Schema.String,
	id: Schema.String,
	title: Schema.String,
	description: Schema.optional(Schema.String),
	variant: Schema.optional(ToastVariant),
	timeout: Schema.optional(Schema.Number),
	/** a toast to close first, by id */
	close: Schema.optional(Schema.String),
})
export type Notice = typeof Notice.Type

const NoticesMessage = UiSchema.TaggedEnum({ ReceivedNotices: { notices: Schema.Array(Notice) } })

export const Notices = Html.component({
	name: "Notices",
	props: Schema.Struct({ notices: Schema.Array(Notice) }),
	model: Schema.Struct({ posted: Schema.Array(Schema.String) }),
	message: NoticesMessage,
	reads: { toast: { owner: ToastProvider, optional: true } },
}).make({
	init: () => ({ posted: [] }),
	subscriptions: ($) => $.props.notices.length === 0 ? [] : [
		Subscription.make("notices", $.props.notices.map((n) => n.key).join("|"), () => Stream.make(NoticesMessage.ReceivedNotices({ notices: $.props.notices }))),
	],
	update: {
		ReceivedNotices: ($, { notices }) => {
			const fresh = notices.filter((n) => !$.model.posted.includes(n.key))
			let step = $.evolve({ posted: (p) => [...p, ...fresh.map((n) => n.key)].slice(-40) })
			for (const n of fresh) {
				if (n.close !== undefined) step = step.send(ToastProvider, closeToast(n.close))
				step = step.send(ToastProvider, showToast({
					id: n.id, title: n.title,
					...(n.description === undefined ? {} : { description: n.description }),
					...(n.variant === undefined ? {} : { variant: n.variant }),
					...(n.timeout === undefined ? {} : { timeout: n.timeout }),
				}))
			}
			return step
		},
	},
	view: (h) => h.span.attrs({ hidden: "" }),
})
