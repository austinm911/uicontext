import { Html } from "@effect/ui/html"
import { Schema } from "effect"

export const ProductEditorPage = Html.component({
	name: "ProductEditorPage",
	props: Schema.Struct({ id: Schema.NullOr(Schema.String), now: Schema.String }),
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ({ model }) => model,
	view: (h) => h.div.children("ProductEditorPage"),
})
