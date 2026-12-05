import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Dropzone } from "../../../../src/upload/Dropzone.ts"
import { only } from "../../../../src/Emit.ts"

const Message = UiSchema.TaggedEnum({ PickedReceipts: { files: Schema.Array(Schema.instanceOf(File)) } })

// The zone checks the rules and hands over the files that pass; your app uploads them
export const ReceiptDrop = (h: Html.H<typeof Message.Type>) =>
	Dropzone(h, {
		props: {
			label: "Upload receipts",
			accept: { types: ["image/*", ".pdf"], typeLabel: "photos or PDFs", typeNoun: "a receipt we can read", maxSize: 10 * 1024 * 1024 },
		},
		onEmit: only({
			RequestedPick: ({ files }) => Message.PickedReceipts({ files }),
		}),
	})
