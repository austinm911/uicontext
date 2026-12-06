import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Profile } from "../../components/Profile.ts"
import { localeSource } from "../../../../Locale.ts"

// `/companies/:id`: one company, its deals and people, what enrichment found, and its history.
export const CompanyPage = Html.component({
	name: "CompanyPage",
	props: Schema.Struct({ id: Schema.String, now: Schema.String }),
	model: Schema.Struct({}),
	message: Schema.Never,
	reads: { locale: localeSource },
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) => Profile(h, { props: { kind: "company", id: h.props.id, now: h.props.now } }),
})
