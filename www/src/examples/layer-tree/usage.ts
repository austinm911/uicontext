import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { LayerTree } from "../../../../src/canvas/LayerTree.ts"
import { CanvasChange, type Shape } from "../../../../src/canvas/Scene.ts"

const Message = UiSchema.TaggedEnum({ RequestedSelect: { ids: Schema.Array(Schema.String) }, RequestedChange: { changes: Schema.Array(CanvasChange) } })

export const Layers = (h: Html.H<typeof Message.Type>, shapes: ReadonlyArray<Shape>, selection: ReadonlyArray<string>) =>
	LayerTree(h, {
		props: { label: "Layers", shapes, selection },
		onEmit: { RequestedSelect: ({ ids }) => Message.RequestedSelect({ ids }), RequestedChange: ({ changes }) => Message.RequestedChange({ changes }) },
	})
