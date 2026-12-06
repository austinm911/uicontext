import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Effort, EffortPicker, ResearchToggle } from "../../../../src/chat/ComposerControls.ts"
import { Composer } from "../../../../src/Composer.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const Message = UiSchema.TaggedEnum({ ToggledResearch: {}, PickedEffort: { effort: Effort } })

const styles = stylex.create({
	frame: { display: "grid", gap: space.lg },
	narrow: { inlineSize: "min(100%, 20rem)" },
	wide: { inlineSize: "min(100%, 36rem)" },
})

// a long German word for Research, with nowhere to break, in a phone-wide composer, an Arabic one beside a disabled
// picker, and research switched on with the picker opening downward
export const ComposerControlsWorstCase = Html.component({
	name: "ComposerControlsWorstCase",
	model: Schema.Struct({ research: Schema.Boolean, effort: Effort }),
	message: Message,
}).make({
	init: () => ({ research: true, effort: "high" }),
	update: {
		ToggledResearch: ($) => $.evolve({ research: (on) => !on }),
		PickedEffort: ($, { effort }) => $.evolve({ effort }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			h.div.key("de").attrs(sx(styles.narrow)).children(
				Composer(h, {
					key: "de",
					props: { agentId: "composer:worst-de", label: "Message", placeholder: "Ask anything", attachments: true, hints: false },
					slots: {
						tools: [
							ResearchToggle(h, { on: model.research, onToggle: Message.ToggledResearch(), label: "Hintergrundrecherche" }),
							EffortPicker(h, { key: "de", props: { value: model.effort, agentId: "effort:worst-de" }, onEmit: { RequestedChange: ({ effort }) => Message.PickedEffort({ effort }) } }),
						],
					},
				}),
			),
			h.div.key("ar").attrs({ dir: "rtl", ...sx(styles.wide) }).children(
				Composer(h, {
					key: "ar",
					props: { agentId: "composer:worst-ar", label: "رسالة", placeholder: "اسأل أي شيء", hints: false },
					slots: {
						tools: [
							ResearchToggle(h, { on: false, onToggle: Message.ToggledResearch(), label: "بحث معمّق" }),
							EffortPicker(h, { key: "ar", props: { value: "low", disabled: true, side: "bottom", agentId: "effort:worst-ar" } }),
						],
					},
				}),
			),
		),
})

export const example = { title: "Worst case", uses: "composer" }
