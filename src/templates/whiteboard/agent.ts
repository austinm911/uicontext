import { Schema } from "effect"
import type { AllowList, TaskTool } from "../../agent/AgentPage.ts"

// What a browser agent may do on the whiteboard: the same moves a person makes, through the same
// `update`. Erasing and deleting ask a person first.

export const tasks: ReadonlyArray<TaskTool> = [
	{
		name: "whiteboard_open_section",
		title: "Open a section",
		description: "Bring a section into view by its frame id: well, improve, actions or flow.",
		target: { id: "whiteboard", action: "RequestedOpenSection" },
		input: Schema.Struct({ section: Schema.String }),
	},
	{
		name: "whiteboard_add_note",
		title: "Add a sticky note",
		description: "Add a sticky note with text at x, y (180 × 180), optionally inside a section by its frame id.",
		target: { id: "board-canvas", action: "AddedShape" },
		input: Schema.Struct({ kind: Schema.Literal("sticky"), x: Schema.Number, y: Schema.Number, w: Schema.Number, h: Schema.Number, text: Schema.String, parent: Schema.optional(Schema.String) }),
	},
]

export const allow: AllowList = {
	actions: ["Whiteboard.*", "BoardPage.*", "CanvasViewport.*", "Comments.*"],
	tasks: tasks.map((task) => task.name),
}
