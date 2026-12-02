import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { InspectPanel } from "../../../../src/canvas/InspectPanel.ts"
import type { Shape } from "../../../../src/canvas/Scene.ts"

const Message = UiSchema.TaggedEnum({ PickedFormat: { format: Schema.Literals(["css", "jsx"]) } })

export const Specs = (h: Html.H<typeof Message.Type>, shape: Shape | null, format: "css" | "jsx") =>
	InspectPanel(h, { shape, format, onFormat: (f) => Message.PickedFormat({ format: f }) })
