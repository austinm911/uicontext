import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { AlignBar, InspectorSection } from "../../../../src/canvas/Inspector.ts"
import { AlignEdge } from "../../../../src/canvas/Scene.ts"

const Message = UiSchema.TaggedEnum({ PickedAlign: { edge: AlignEdge }, PickedDistribute: { axis: Schema.Literals(["x", "y"]) } })

export const Position = (h: Html.H<typeof Message.Type>, selected: number) =>
	InspectorSection(h, {
		title: "Position",
		children: [AlignBar(h, { count: selected, onAlign: (edge) => Message.PickedAlign({ edge }), onDistribute: (axis) => Message.PickedDistribute({ axis }) })],
	})
