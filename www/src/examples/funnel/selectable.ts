import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Funnel } from "../../../../src/charts/Funnel.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { trialFunnel } from "../_shared/metrics.ts"

const styles = stylex.create({
	root: { display: "grid", gap: space.md, inlineSize: "100%" },
	note: { margin: 0, color: color.muted, fontSize: font.sm },
})

const Message = UiSchema.TaggedEnum({ PickedFunnelStep: { id: Schema.String } })

// Each step is a button: pick one to list the people who stopped there.
export const SelectableFunnel = Html.component({
	name: "SelectableFunnel",
	model: Schema.Struct({ step: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ step: null }),
	update: { PickedFunnelStep: ($, { id }) => $.evolve({ step: (step) => (step === id ? null : id) }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.root)).children(
			Funnel(h, { label: "Trial to paid, last 30 days", steps: trialFunnel, selected: model.step ?? undefined, select: (id) => Message.PickedFunnelStep({ id }), color: 7 }),
			h.p.attrs({ role: "status", ...sx(styles.note) }).children(
				model.step === null ? "Pick a step to see who stopped there." : `Showing people who reached “${trialFunnel.find((s) => s.id === model.step)?.label ?? ""}” and went no further.`,
			),
		),
})

export const example = { title: "Pick a step", description: "Steps as buttons, to filter a report.", stage: "fill" }
