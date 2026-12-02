import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { type MemoryEntry, MemoryViewer } from "../../../../src/kit/Memory.ts"

const Message = UiSchema.TaggedEnum({
	CorrectedMemory: { entry: Schema.String, text: Schema.String },
	ForgotMemory: { entry: Schema.String },
	ImportedMemory: { files: Schema.Array(Schema.instanceOf(File)) },
})

// your app stores the entries; the viewer asks for each change
export const Remembered = (h: Html.H<typeof Message.Type>, entries: ReadonlyArray<MemoryEntry>) =>
	MemoryViewer(h, {
		props: { id: "grace", label: "What your assistant remembers", entries, can: ["correct", "forget", "import"], timeZone: "Europe/London" },
		onEmit: {
			RequestedCorrect: ({ entry, text }) => Message.CorrectedMemory({ entry, text }),
			RequestedForget: ({ entry }) => Message.ForgotMemory({ entry }),
			RequestedImport: ({ files }) => Message.ImportedMemory({ files }),
			RequestedApprove: () => undefined,
			RequestedReject: () => undefined,
			RequestedMemory: () => undefined,
			RequestedReset: () => undefined,
		},
	})
