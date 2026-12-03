import { Html } from "@effect/ui/html"
import { Schema } from "effect"

export const AccountPage = Html.component({
	name: "AccountPage",
	props: Schema.Struct({ now: Schema.String }),
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ({ model }) => model,
	view: (h) => h.div.children("AccountPage"),
})
