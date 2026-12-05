import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { VoiceInput } from "../../../../src/chat/VoiceInput.ts"
import { only } from "../../../../src/Emit.ts"

const Message = UiSchema.TaggedEnum({
	SpokeVoice: { audio: Schema.instanceOf(Blob), seconds: Schema.Number },
	FinishedVoice: { audio: Schema.instanceOf(Blob), seconds: Schema.Number },
	CancelledVoice: {},
})

// transcribe `Spoke` for the live preview (pass it back as `transcript`), and `Finished` to send
export const Dictation = (h: Html.H<typeof Message.Type>, heard: string) =>
	VoiceInput(h, {
		props: { transcript: heard },
		onEmit: only({
			Spoke: ({ audio, seconds }) => Message.SpokeVoice({ audio, seconds }),
			Finished: ({ audio, seconds }) => Message.FinishedVoice({ audio, seconds }),
			RequestedCancel: () => Message.CancelledVoice(),
		}),
	})
