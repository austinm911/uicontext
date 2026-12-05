import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import type { Actor } from "../../../../src/domain/Actor.ts"
import type { Outcome } from "../../../../src/domain/Outcome.ts"
import { Comments, type CommentThread } from "../../../../src/Comments.ts"
import { only } from "../../../../src/Emit.ts"

const Message = UiSchema.TaggedEnum({
	RequestedPostComment: { request: Schema.String, thread: Schema.NullOr(Schema.String), body: Schema.String },
	RequestedEditComment: { request: Schema.String, comment: Schema.String, body: Schema.String },
	RequestedDeleteComment: { request: Schema.String, comment: Schema.String },
	RequestedResolveThread: { thread: Schema.String, resolved: Schema.Boolean },
	RequestedReaction: { comment: Schema.String, emoji: Schema.String, on: Schema.Boolean },
})

// posts, edits and deletes carry a request id: answer each through `outcomes`
export const IssueComments = (
	h: Html.H<typeof Message.Type>,
	issue: { readonly threads: ReadonlyArray<CommentThread>; readonly me: Actor; readonly outcomes: ReadonlyArray<Outcome> },
) =>
	Comments(h, {
		props: { label: "Comments", threads: issue.threads, me: issue.me, outcomes: issue.outcomes },
		onEmit: only({
			RequestedPost: ({ request, thread, body }) => Message.RequestedPostComment({ request, thread, body }),
			RequestedEdit: ({ request, comment, body }) => Message.RequestedEditComment({ request, comment, body }),
			RequestedDelete: ({ request, comment }) => Message.RequestedDeleteComment({ request, comment }),
			RequestedResolve: ({ thread, resolved }) => Message.RequestedResolveThread({ thread, resolved }),
			RequestedReaction: ({ comment, emoji, on }) => Message.RequestedReaction({ comment, emoji, on }),
		}),
	})
