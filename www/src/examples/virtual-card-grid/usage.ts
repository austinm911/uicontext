import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { VirtualCardGrid } from "../../../../src/VirtualCardGrid.ts"

const Message = UiSchema.TaggedEnum({ Resized: { width: Schema.Number } })

export const Products = (h: Html.H<typeof Message.Type>, width: number, names: ReadonlyArray<string>) =>
	VirtualCardGrid(h, { label: "Products", count: names.length, width, onResize: (w) => Message.Resized({ width: w }), item: (i) => h.div.children(names[i] ?? "") })
