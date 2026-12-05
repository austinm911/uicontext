import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { FlowDiagram } from "../../../../src/FlowDiagram.ts"

export const EmptyWorkflow = Html.component({
	name: "EmptyWorkflow",
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) =>
		FlowDiagram(h, {
			props: { id: "new", agentId: "canvas:empty", label: "Untitled workflow", steps: [], can: ["add"] },
		}),
})

export const example = { title: "A new workflow", description: "With no steps yet, the board asks for the trigger first.", order: 2 }
