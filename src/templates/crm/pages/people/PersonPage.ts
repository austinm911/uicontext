import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Profile } from "../../components/Profile.ts"
import { localeSource } from "../../../../Locale.ts"

// `/people/:id`: one person, the deals they're on, their tasks, and every touch with them.
export const PersonPage = Html.component({
	name: "PersonPage",
	props: Schema.Struct({ id: Schema.String, now: Schema.String }),
	model: Schema.Struct({}),
	message: Schema.Never,
	reads: { locale: localeSource },
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) => Profile(h, { props: { kind: "person", id: h.props.id, now: h.props.now } }),
})
