import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { WorkflowCanvas } from "../../../../src/kit/Canvas.ts"

export const EmptyWorkflow = Html.component({
	name: "EmptyWorkflow",
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) =>
		WorkflowCanvas(h, {
			props: { id: "new", agentId: "canvas:empty", label: "Untitled workflow", steps: [], can: ["add"] },
			onEmit: {
				RequestedAdd: () => undefined,
				RequestedSelect: () => undefined,
				RequestedSelectPath: () => undefined,
				RequestedAddPath: () => undefined,
				RequestedMove: () => undefined,
				RequestedDuplicate: () => undefined,
				RequestedDisable: () => undefined,
				RequestedRemove: () => undefined,
				RequestedEdit: () => undefined,
			},
		}),
})

export const example = { title: "A new workflow", description: "With no steps yet, the board asks for the trigger first.", order: 2 }
