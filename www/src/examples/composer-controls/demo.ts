import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Effort, EffortPicker, ResearchToggle } from "../../../../src/chat/ComposerControls.ts"
import { Composer } from "../../../../src/kit/Composer.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "Research and effort in the composer",
	description: "Research stays pressed for the next message. Effort sets how long a reasoning model thinks; each level says what it's for.",
	order: 1,
	uses: "composer",
}

const Message = UiSchema.TaggedEnum({ ToggledResearch: {}, PickedEffort: { effort: Effort }, Sent: { text: Schema.String } })

const styles = stylex.create({ frame: { display: "grid", gap: space.md, width: "min(100%, 36rem)" }, note: { margin: 0, color: color.muted, fontSize: font.sm } })

export const ComposerControlsDemo = Html.component({
	name: "ComposerControlsDemo",
	model: Schema.Struct({ research: Schema.Boolean, effort: Effort, sent: Schema.String }),
	message: Message,
}).make({
	init: () => ({ research: false, effort: "medium", sent: "" }),
	update: {
		ToggledResearch: ($) => $.evolve({ research: (on) => !on }),
		PickedEffort: ($, { effort }) => $.evolve({ effort }),
		// research is for one message
		Sent: ($, { text }) => $.evolve({ sent: `${$.model.research ? "Researching" : "Asking"} at ${$.model.effort} effort: ${text}`, research: false }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			Composer(h, {
				props: { label: "Message", placeholder: model.research ? "What should I research?" : "How can I help today?", attachments: true, hints: false },
				onEmit: { RequestedSend: ({ text }) => Message.Sent({ text }), RequestedAttach: () => undefined, RequestedStop: () => undefined, RequestedSchedule: () => undefined, RequestedPickShortcut: () => undefined, RequestedEditLast: () => undefined, RequestedDraft: () => undefined },
				slots: {
					tools: [
						ResearchToggle(h, { on: model.research, onToggle: Message.ToggledResearch() }),
						EffortPicker(h, { props: { value: model.effort }, onEmit: { RequestedChange: ({ effort }) => Message.PickedEffort({ effort }) } }),
					],
				},
			}),
			model.sent !== "" && h.p.attrs({ role: "status", ...sx(styles.note) }).children(model.sent),
		),
})
