import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import type { UploadItem } from "../../../../src/domain/Upload.ts"
import { UploadQueue } from "../../../../src/upload/UploadQueue.ts"

const Message = UiSchema.TaggedEnum({
	RequestedFileChange: { id: Schema.String, action: Schema.Literals(["cancel", "retry", "remove"]) },
})

// `files` comes from your transfer: each file's bytes sent and its Outcome (Pending, Accepted, Refused)
export const Attachments = (h: Html.H<typeof Message.Type>, files: ReadonlyArray<UploadItem>) =>
	UploadQueue(h, {
		props: { label: "Attachments", files },
		onEmit: {
			RequestedCancel: ({ id }) => Message.RequestedFileChange({ id, action: "cancel" }),
			RequestedRetry: ({ id }) => Message.RequestedFileChange({ id, action: "retry" }),
			RequestedRemove: ({ id }) => Message.RequestedFileChange({ id, action: "remove" }),
			RequestedPause: () => undefined,
			RequestedResume: () => undefined,
			RequestedClearDone: () => undefined,
		},
	})
