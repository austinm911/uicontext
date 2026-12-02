import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { NumberScrubber } from "../../../../src/canvas/NumberScrubber.ts"

const Message = UiSchema.TaggedEnum({ RequestedSet: { value: Schema.Number }, RequestedShift: { by: Schema.Number } })

// Three cards with different widths: the field reads Mixed. `+8` or a scrub widens each by the same
// amount; a plain number sets them all.
export const MixedWidths = Html.component({
	name: "MixedWidths",
	model: Schema.Struct({ widths: Schema.Array(Schema.Number) }),
	message: Message,
}).make({
	init: () => ({ widths: [320, 342, 360] }),
	update: {
		RequestedSet: ($, { value }) => $.evolve({ widths: (ws) => ws.map(() => value) }),
		RequestedShift: ($, { by }) => $.evolve({ widths: (ws) => ws.map((w) => Math.max(1, w + by)) }),
	},
	view: (h, { widths }) =>
		h.div.children(
			NumberScrubber(h, {
				props: { label: "W", name: "Width", value: widths.every((w) => w === widths[0]) ? widths[0]! : null, min: 1 },
				onEmit: { RequestedValue: ({ value }) => Message.RequestedSet({ value }), RequestedShift: ({ by }) => Message.RequestedShift({ by }) },
			}),
			h.p.children(`Widths: ${widths.join(", ")}`),
		),
})

export const example = { title: "Mixed values", description: "Several layers that differ: relative changes shift each one." }
