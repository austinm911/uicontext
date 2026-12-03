import { Html } from "@effect/ui/html"
import { Schema } from "effect"

export const AddressesPage = Html.component({
	name: "AddressesPage",
	props: Schema.Struct({  }),
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ({ model }) => model,
	view: (h) => h.div.children("AddressesPage"),
})
