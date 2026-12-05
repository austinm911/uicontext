import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { type CodeFormat, InspectPanel } from "../../../../src/canvas/InspectPanel.ts"
import { sx } from "../../../../src/Sx.ts"
import { habitScreens } from "../_shared/canvas.ts"
import { corner } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ panel: { inlineSize: "min(100%, 300px)", borderWidth: 1, borderStyle: "solid", borderColor: "light-dark(#ececef, #232327)", borderRadius: corner.card } })

const Message = UiSchema.TaggedEnum({ PickedFormat: { format: Schema.Literals(["css", "jsx"]) } })

const card = habitScreens.find((s) => s.id === "home-card-1")!
const home = habitScreens.find((s) => s.id === "home")!

// A habit card's specs, its position in its frame, and its CSS with a copy button.
export const CardSpecs = Html.component({
	name: "CardSpecs",
	model: Schema.Struct({ format: Schema.Literals(["css", "jsx"]) }),
	message: Message,
}).make({
	init: () => ({ format: "css" as CodeFormat }),
	update: { PickedFormat: ($, { format }) => $.evolve({ format }) },
	view: (h, { format }) =>
		h.div.attrs(sx(styles.panel)).children(InspectPanel(h, { shape: card, parent: home, format, onFormat: (f) => Message.PickedFormat({ format: f }) })),
})

export const example = { title: "A card's specs", description: "Position in its frame, size, radius, fill and shadow, and the CSS to copy." }
