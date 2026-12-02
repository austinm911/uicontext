import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { boardTools, ToolPalette } from "../../../../src/canvas/ToolPalette.ts"
import { CanvasTool } from "../../../../src/canvas/Viewport.ts"

const Message = UiSchema.TaggedEnum({ PickedTool: { tool: CanvasTool } })

export const Tools = (h: Html.H<typeof Message.Type>, tool: CanvasTool) =>
	ToolPalette(h, { tool, groups: boardTools, onPick: (picked) => Message.PickedTool({ tool: picked }) })
