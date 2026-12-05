import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { VoiceInput } from "../../../../src/chat/VoiceInput.ts"
import { Composer } from "../../../../src/kit/Composer.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "Talk to the assistant",
	description: "Tap the mic and talk, then Send or Escape; or hold it and let go to send. This demo writes a sample transcript in place of a speech-to-text service.",
	order: 1,
	uses: "composer",
}

const words = "Draft a reply to Dana saying the export fix ships Thursday and thank her for the logs".split(" ")
const heardAt = (seconds: number) => words.slice(0, Math.min(words.length, Math.round(seconds * 2.5))).join(" ")

const Message = UiSchema.TaggedEnum({
	SpokeVoice: { seconds: Schema.Number },
	FinishedVoice: { seconds: Schema.Number },
	CancelledVoice: {},
})

const styles = stylex.create({
	frame: { display: "grid", gap: space.lg, inlineSize: "min(100%, 36rem)" },
	sent: { margin: 0, color: color.muted, fontSize: font.sm, minHeight: "1.5em" },
})

export const VoiceDemo = Html.component({
	name: "VoiceDemo",
	model: Schema.Struct({ heard: Schema.String, sent: Schema.String }),
	message: Message,
}).make({
	init: () => ({ heard: "", sent: "" }),
	update: {
		SpokeVoice: ($, { seconds }) => $.evolve({ heard: heardAt(seconds) }),
		FinishedVoice: ($, { seconds }) => $.evolve({ heard: "", sent: heardAt(seconds) }),
		CancelledVoice: ($) => $.evolve({ heard: "" }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			Composer(h, {
				props: { label: "Message the assistant", placeholder: "Ask anything", hints: false },
				onEmit: { RequestedSend: () => undefined, RequestedAttach: () => undefined, RequestedStop: () => undefined, RequestedSchedule: () => undefined, RequestedPickShortcut: () => undefined, RequestedEditLast: () => undefined, RequestedDraft: () => undefined },
				slots: {
					tools: VoiceInput(h, {
						props: { transcript: model.heard },
						onEmit: {
							Started: () => undefined,
							Spoke: ({ seconds }) => Message.SpokeVoice({ seconds }),
							Finished: ({ seconds }) => Message.FinishedVoice({ seconds }),
							RequestedCancel: () => Message.CancelledVoice(),
						},
					}),
				},
			}),
			h.p.attrs({ role: "status", ...sx(styles.sent) }).children(model.sent === "" ? "" : `Sent: “${model.sent}”`),
		),
})
