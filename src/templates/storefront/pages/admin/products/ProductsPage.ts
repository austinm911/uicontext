import { Html } from "@effect/ui/html"
import { Schema } from "effect"

export const ProductsPage = Html.component({
	name: "ProductsPage",
	props: Schema.Struct({ now: Schema.String }),
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ({ model }) => model,
	view: (h) => h.div.children("ProductsPage"),
})
