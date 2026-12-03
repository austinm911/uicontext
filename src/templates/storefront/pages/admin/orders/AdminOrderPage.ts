import { Html } from "@effect/ui/html"
import { Schema } from "effect"

export const AdminOrderPage = Html.component({
	name: "AdminOrderPage",
	props: Schema.Struct({ id: Schema.String, now: Schema.String }),
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ({ model }) => model,
	view: (h) => h.div.children("AdminOrderPage"),
})
