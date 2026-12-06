import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { VoiceInput } from "../../../../src/chat/VoiceInput.ts"
import { Composer } from "../../../../src/Composer.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { only } from "../../../../src/Emit.ts"
import { longUrl } from "../_shared/worst-data.ts"

// a long run-on dictation: a URL with nowhere to break, Arabic and Chinese mid-sentence, emoji and a
// long number, so the one-line transcript has to keep its newest words in view
const words = [
	"Okay so for the Northwind renewal send Aleksandra Wiśniewska-Kowalczyk the link", longUrl,
	"and tell her the total is $1,284,903.57 for 10,000 seats, then reply to", "مرحبا، شكراً على التقرير",
	"and to 王秀英 saying 第三季度报告已经完成 🎉🎉 and remind everyone the deadline moved to March 31 2031",
].join(" ").split(" ")
const heardAt = (seconds: number) => words.slice(0, Math.min(words.length, Math.round(seconds * 4))).join(" ")

const Message = UiSchema.TaggedEnum({
	SpokeVoice: { seconds: Schema.Number },
	FinishedVoice: { seconds: Schema.Number },
	CancelledVoice: {},
})

const styles = stylex.create({
	frame: { display: "grid", gap: space.lg, inlineSize: "min(100%, 36rem)" },
	sent: { margin: 0, color: color.muted, fontSize: font.sm, minHeight: "1.5em", overflowWrap: "anywhere" },
})

export const VoiceInputWorstCase = Html.component({
	name: "VoiceInputWorstCase",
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
				slots: {
					tools: VoiceInput(h, {
						props: { transcript: model.heard },
						onEmit: only({
							Spoke: ({ seconds }) => Message.SpokeVoice({ seconds }),
							Finished: ({ seconds }) => Message.FinishedVoice({ seconds }),
							RequestedCancel: () => Message.CancelledVoice(),
						}),
					}),
				},
			}),
			h.p.attrs({ role: "status", ...sx(styles.sent) }).children(model.sent === "" ? "" : `Sent: “${model.sent}”`),
		),
})

export const example = { title: "Worst case", uses: "composer" }
