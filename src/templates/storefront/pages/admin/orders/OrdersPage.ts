import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { StoreRoute } from "../../../routes.ts"

export const OrdersPage = Html.component({
	name: "OrdersPage",
	props: Schema.Struct({ route: StoreRoute.cases.Orders, now: Schema.String }),
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ({ model }) => model,
	view: (h) => h.div.children("OrdersPage"),
})
