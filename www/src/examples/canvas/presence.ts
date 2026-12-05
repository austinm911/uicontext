import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { CanvasViewport, CanvasViewportEvents } from "../../../../src/canvas/Viewport.ts"
import { sx } from "../../../../src/Sx.ts"
import { habitScreens } from "../_shared/canvas.ts"
import { corner } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ stage: { blockSize: 480, inlineSize: "100%", borderRadius: corner.card, overflow: "hidden" } })

const Message = UiSchema.TaggedEnum({ RequestedCanvas: { event: CanvasViewportEvents } })

const peers = [
	{ id: "priya", name: "Priya", color: "#E5484D", cursor: { x: 640, y: 300 }, selection: ["home-card-2"] },
	{ id: "tom", name: "Tom", color: "#30A46C", cursor: { x: 250, y: 560 }, selection: ["welcome-title"] },
]
const pins = [
	{ id: "gap", x: 820, y: 250, author: "Priya Raman", color: "#E5484D", count: 2, preview: "Can we tighten the gap to 12?" },
	{ id: "copy", x: 330, y: 430, author: "Tom Okafor", color: "#30A46C", count: 1, preview: "Copy approved ✓" },
]

// View and comment only: people can select and measure, follow others' cursors and selections, and
// open the comment pins, but not change the file.
export const ReviewCanvas = Html.component({
	name: "ReviewCanvas",
	model: Schema.Struct({ selection: Schema.Array(Schema.String), open: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ selection: [], open: null }),
	update: {
		RequestedCanvas: ($, { event }) =>
			event._tag === "RequestedSelect" ? $.evolve({ selection: event.ids })
				: event._tag === "RequestedOpenPin" ? $.evolve({ open: event.id })
				: $.model,
	},
	view: (h, { selection, open }) =>
		h.div.attrs(sx(styles.stage)).children(CanvasViewport(h, {
			props: { label: "Habit app — review", shapes: habitScreens, selection, tool: "select", can: ["comment"], peers, pins, activePin: open, agentId: "canvas-review" },
			onEmit: (event) => Message.RequestedCanvas({ event }),
		})),
})

export const example = { title: "Review with others", description: "Collaborators' cursors and selections, comment pins, and a canvas that only views and comments.", order: 3, stage: "fill" }
